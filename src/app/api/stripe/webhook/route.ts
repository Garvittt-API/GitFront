import { createHmac, timingSafeEqual } from 'node:crypto';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { marketplaceListings, marketplacePurchases } from '@/db/schema/community';
import { stripeConnectedAccounts } from '@/db/schema/stripe-connect';
import { webhookEvents } from '@/db/schema/workspace';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
const MAX_WEBHOOK_BYTES = 256_000;
const SIGNATURE_TOLERANCE_SECONDS = 300;

type StripeObject = Record<string, unknown>;
interface StripeEvent {
  id: string;
  type: string;
  created?: number;
  data: { object: StripeObject };
}

export function verifyStripeSignature(rawBody: string, header: string, secret: string, nowMs = Date.now()): boolean {
  const values = header.split(',').map((part) => part.trim().split('=', 2));
  const timestamp = values.find(([key]) => key === 't')?.[1];
  const signatures = values.filter(([key]) => key === 'v1').map(([, value]) => value).filter((value): value is string => Boolean(value));
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  const age = Math.abs(nowMs / 1000 - Number(timestamp));
  if (age > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const actual = Buffer.from(signature, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

function stringValue(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'string') return value.id;
  return null;
}

function metadataValue(object: StripeObject, key: string): string | null {
  const metadata = object.metadata;
  if (!metadata || typeof metadata !== 'object') return null;
  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
}

function normalizeStatus(status: unknown): 'active' | 'past_due' | 'canceled' | 'incomplete' {
  if (status === 'active' || status === 'trialing') return 'active';
  if (status === 'past_due' || status === 'unpaid') return 'past_due';
  if (status === 'canceled') return 'canceled';
  return 'incomplete';
}

function subscriptionInterval(object: StripeObject): 'monthly' | 'annual' | null {
  const items = object.items as { data?: Array<{ price?: { recurring?: { interval?: string } } }> } | undefined;
  const interval = items?.data?.[0]?.price?.recurring?.interval;
  return interval === 'year' ? 'annual' : interval === 'month' ? 'monthly' : null;
}

async function processEvent(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], event: StripeEvent) {
  const object = event.data.object;
  if (event.type === 'account.updated') {
    const accountId = stringValue(object.id);
    if (!accountId) return;
    await tx.update(stripeConnectedAccounts).set({
      detailsSubmitted: object.details_submitted === true,
      chargesEnabled: object.charges_enabled === true,
      payoutsEnabled: object.payouts_enabled === true,
      updatedAt: new Date(),
    }).where(eq(stripeConnectedAccounts.accountId, accountId));
    return;
  }

  if (event.type.startsWith('customer.subscription.')) {
    const userId = metadataValue(object, 'userId');
    if (!userId) throw new Error('Subscription event missing userId metadata');
    const status = normalizeStatus(object.status);
    const plan = status === 'active' || status === 'past_due' ? 'pro' : 'free';
    const currentPeriodEnd = typeof object.current_period_end === 'number'
      ? new Date(object.current_period_end * 1000)
      : null;
    const stripeCustomerId = stringValue(object.customer);
    const stripeSubscriptionId = stringValue(object.id);
    const cancelAtPeriodEnd = object.cancel_at_period_end === true;
    await tx.insert(billingAccounts).values({
      userId,
      stripeCustomerId,
      stripeSubscriptionId,
      plan,
      subscriptionStatus: status,
      billingInterval: subscriptionInterval(object),
      currentPeriodEnd,
      cancelAtPeriodEnd,
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: billingAccounts.userId,
      set: {
        stripeCustomerId,
        stripeSubscriptionId,
        plan,
        subscriptionStatus: status,
        billingInterval: subscriptionInterval(object),
        currentPeriodEnd,
        cancelAtPeriodEnd,
        updatedAt: new Date(),
      },
    });
    return;
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    if (object.mode !== 'payment' || object.payment_status !== 'paid') return;
    const userId = stringValue(object.client_reference_id) ?? metadataValue(object, 'userId');
    if (!userId) return;

    if (metadataValue(object, 'flow') === 'marketplace') {
      const purchaseId = metadataValue(object, 'purchaseId');
      const sessionId = stringValue(object.id);
      const paymentIntentId = stringValue(object.payment_intent);
      const amount = typeof object.amount_total === 'number' ? object.amount_total : -1;
      if (!purchaseId || !sessionId || amount < 0) return;
      const [purchase] = await tx.update(marketplacePurchases).set({
        stripeSessionId: sessionId,
        status: 'paid',
        paymentIntentId,
        paidAt: new Date(),
      }).where(and(
        eq(marketplacePurchases.id, purchaseId),
        eq(marketplacePurchases.buyerUserId, userId),
        or(eq(marketplacePurchases.stripeSessionId, sessionId), isNull(marketplacePurchases.stripeSessionId)),
        eq(marketplacePurchases.amountCents, amount),
        eq(marketplacePurchases.status, 'pending'),
      )).returning({ listingId: marketplacePurchases.listingId });
      if (purchase) {
        await tx.update(marketplaceListings).set({ salesCount: sql`${marketplaceListings.salesCount} + 1` })
          .where(eq(marketplaceListings.id, purchase.listingId));
      }
      return;
    }

    if (metadataValue(object, 'plan') !== 'one-time') return;
    const customer = stringValue(object.customer);
    await tx.insert(billingAccounts).values({
      userId,
      stripeCustomerId: customer,
      oneTimeReadmeCredits: 1,
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: billingAccounts.userId,
      set: {
        stripeCustomerId: customer,
        oneTimeReadmeCredits: sql`${billingAccounts.oneTimeReadmeCredits} + 1`,
        updatedAt: new Date(),
      },
    });
    return;
  }

  if (event.type === 'charge.refunded') {
    const paymentIntentId = stringValue(object.payment_intent);
    const amount = typeof object.amount === 'number' ? object.amount : 0;
    const refunded = typeof object.amount_refunded === 'number' ? object.amount_refunded : 0;
    if (!paymentIntentId || refunded < amount) return;
    const [purchase] = await tx.update(marketplacePurchases).set({ status: 'refunded' })
      .where(and(
        eq(marketplacePurchases.paymentIntentId, paymentIntentId),
        eq(marketplacePurchases.status, 'paid'),
      )).returning({ listingId: marketplacePurchases.listingId });
    if (purchase) {
      await tx.update(marketplaceListings).set({ salesCount: sql`greatest(0, ${marketplaceListings.salesCount} - 1)` })
        .where(eq(marketplaceListings.id, purchase.listingId));
    }
    return;
  }

  if (event.type === 'invoice.payment_failed') {
    const subscriptionId = stringValue(object.subscription);
    if (!subscriptionId) return;
    await tx.update(billingAccounts).set({
      subscriptionStatus: 'past_due',
      updatedAt: new Date(),
    }).where(eq(billingAccounts.stripeSubscriptionId, subscriptionId));
  }
  // Successful subscription state is applied from customer.subscription.updated
  // instead; invoice.paid may arrive out of order after cancellation.
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook endpoint is not configured.' }, { status: 503 });
  const signature = request.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Missing Stripe signature.' }, { status: 400 });

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_WEBHOOK_BYTES) return NextResponse.json({ error: 'Webhook payload too large.' }, { status: 413 });
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) return NextResponse.json({ error: 'Webhook payload too large.' }, { status: 413 });
  if (!verifyStripeSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: 'Invalid Stripe signature.' }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    const parsed = JSON.parse(rawBody) as Partial<StripeEvent>;
    if (!parsed.id || typeof parsed.id !== 'string' || !parsed.type || typeof parsed.type !== 'string' || !parsed.data?.object) {
      return NextResponse.json({ error: 'Malformed Stripe event.' }, { status: 400 });
    }
    event = parsed as StripeEvent;
  } catch {
    return NextResponse.json({ error: 'Malformed Stripe event.' }, { status: 400 });
  }

  try {
    const processed = await db.transaction(async (tx) => {
      const [inserted] = await tx.insert(webhookEvents).values({
        provider: 'stripe',
        eventId: event.id,
        eventType: event.type,
        // Store a minimal audit envelope, never payment address or customer payload.
        payload: { id: event.id, type: event.type, created: event.created ?? null },
      }).onConflictDoNothing({ target: [webhookEvents.provider, webhookEvents.eventId] })
        .returning({ id: webhookEvents.id });
      if (!inserted) return false;
      await processEvent(tx, event);
      await tx.update(webhookEvents).set({ processed: true })
        .where(sql`${webhookEvents.id} = ${inserted.id}`);
      return true;
    });
    return NextResponse.json({ received: true, duplicate: !processed });
  } catch (error) {
    logger.error('Stripe webhook processing failed', {
      eventId: event.id,
      eventType: event.type,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Webhook processing failed; retry delivery.' }, { status: 500 });
  }
}
