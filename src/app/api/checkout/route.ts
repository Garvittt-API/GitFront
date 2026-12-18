import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { marketplaceListings, marketplacePurchases } from '@/db/schema/community';
import { billingAccounts } from '@/db/schema/billing';
import { stripeConnectedAccounts } from '@/db/schema/stripe-connect';
import { logger } from '@/lib/logger';

/**
 * GET /api/checkout?plan=monthly|annual|one-time or ?listing=<listing UUID>
 * All product prices and seller destinations are resolved server-side.
 */

const PLAN_PRICE_ENV = {
  monthly: 'STRIPE_PRICE_PRO_MONTHLY',
  annual: 'STRIPE_PRICE_PRO_ANNUAL',
  'one-time': 'STRIPE_PRICE_ONE_README',
} as const;

type PlanKey = keyof typeof PLAN_PRICE_ENV;

function isPlanKey(value: string | null): value is PlanKey {
  return value !== null && Object.hasOwn(PLAN_PRICE_ENV, value);
}

function relativeRedirect(path: string): Response {
  return new Response(null, { status: 303, headers: { Location: path } });
}

async function marketplaceCheckout(request: Request, buyerUserId: string, listingId: string, stripeKey: string) {
  if (!z.uuid().safeParse(listingId).success) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  try {
    const [item] = await db.select({
      id: marketplaceListings.id,
      authorUserId: marketplaceListings.authorUserId,
      title: marketplaceListings.title,
      description: marketplaceListings.description,
      priceCents: marketplaceListings.priceCents,
      currency: marketplaceListings.currency,
      accountId: stripeConnectedAccounts.accountId,
      payoutsEnabled: stripeConnectedAccounts.payoutsEnabled,
      chargesEnabled: stripeConnectedAccounts.chargesEnabled,
    }).from(marketplaceListings)
      .innerJoin(stripeConnectedAccounts, eq(stripeConnectedAccounts.userId, marketplaceListings.authorUserId))
      .where(and(eq(marketplaceListings.id, listingId), eq(marketplaceListings.status, 'published')))
      .limit(1);

    if (!item || item.priceCents <= 0) return NextResponse.json({ error: 'Paid listing not found.' }, { status: 404 });
    if (item.authorUserId === buyerUserId) return NextResponse.json({ error: 'You cannot purchase your own listing.' }, { status: 400 });
    if (!item.payoutsEnabled || !item.chargesEnabled) return NextResponse.json({ error: 'This seller has not completed payout onboarding.' }, { status: 409 });

    const feePercent = Number(process.env.MARKETPLACE_PLATFORM_FEE_PERCENT ?? 10);
    if (!Number.isInteger(feePercent) || feePercent < 0 || feePercent > 30) {
      return NextResponse.json({ error: 'Marketplace fee configuration is invalid.' }, { status: 503 });
    }
    const platformFeeCents = Math.floor(item.priceCents * feePercent / 100);
    const [purchase] = await db.insert(marketplacePurchases).values({
      listingId: item.id,
      buyerUserId,
      sellerUserId: item.authorUserId,
      amountCents: item.priceCents,
      platformFeeCents,
      currency: item.currency.toUpperCase(),
      status: 'pending',
    }).returning({ id: marketplacePurchases.id });
    if (!purchase) throw new Error('Could not create purchase record');

    const appUrl = process.env.APP_URL ?? new URL(request.url).origin;
    const params = new URLSearchParams({
      mode: 'payment',
      'line_items[0][price_data][currency]': item.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(item.priceCents),
      'line_items[0][price_data][product_data][name]': item.title,
      'line_items[0][price_data][product_data][description]': item.description,
      'line_items[0][quantity]': '1',
      'payment_intent_data[application_fee_amount]': String(platformFeeCents),
      'payment_intent_data[transfer_data][destination]': item.accountId,
      'payment_intent_data[metadata][flow]': 'marketplace',
      'payment_intent_data[metadata][purchaseId]': purchase.id,
      'payment_intent_data[metadata][userId]': buyerUserId,
      client_reference_id: buyerUserId,
      'metadata[flow]': 'marketplace',
      'metadata[purchaseId]': purchase.id,
      'metadata[userId]': buyerUserId,
      'metadata[listingId]': item.id,
      success_url: `${appUrl}/marketplace?checkout=success`,
      cancel_url: `${appUrl}/marketplace?checkout=cancelled`,
    });

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const result = await response.json() as { id?: string; url?: string };
    if (!response.ok || !result.id || !result.url || new URL(result.url).protocol !== 'https:') {
      await db.update(marketplacePurchases).set({ status: 'failed' }).where(eq(marketplacePurchases.id, purchase.id));
      logger.error('Stripe marketplace checkout creation failed', { status: response.status, listingId: item.id });
      return NextResponse.json({ error: 'Could not start secure checkout.' }, { status: 502 });
    }
    await db.update(marketplacePurchases).set({ stripeSessionId: result.id }).where(eq(marketplacePurchases.id, purchase.id));
    return NextResponse.redirect(result.url, 303);
  } catch (error) {
    logger.error('Marketplace checkout failed', { listingId, error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not start marketplace checkout.' }, { status: 503 });
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedPlan = url.searchParams.get('plan');
  const plan: PlanKey = isPlanKey(requestedPlan) ? requestedPlan : 'monthly';
  const listingId = url.searchParams.get('listing');
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    const destination = listingId
      ? `/api/checkout?listing=${encodeURIComponent(listingId)}`
      : `/api/checkout?plan=${plan}`;
    return relativeRedirect(`/auth/signin?callbackUrl=${encodeURIComponent(destination)}`);
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (listingId) {
    if (!stripeKey) return relativeRedirect('/marketplace?billing=unavailable');
    return marketplaceCheckout(request, userId, listingId, stripeKey);
  }

  if (plan !== 'one-time') {
    try {
      const [existing] = await db.select({ plan: billingAccounts.plan, status: billingAccounts.subscriptionStatus })
        .from(billingAccounts).where(eq(billingAccounts.userId, userId)).limit(1);
      if (existing?.plan === 'pro' && (existing.status === 'active' || existing.status === 'past_due')) {
        return relativeRedirect('/dashboard?billing=already-active');
      }
    } catch (error) {
      logger.error('Could not verify existing subscription before checkout', { error: error instanceof Error ? error.message : String(error) });
      return relativeRedirect('/pricing?billing=unavailable');
    }
  }
  const priceId = process.env[PLAN_PRICE_ENV[plan]];
  const introCoupon = process.env.STRIPE_COUPON_PRO_INTRO;
  if (!stripeKey || !priceId || (plan === 'monthly' && !introCoupon)) {
    logger.warn('Checkout requested without complete Stripe configuration', { plan });
    return relativeRedirect('/pricing?billing=unavailable');
  }

  try {
    const appUrl = process.env.APP_URL ?? url.origin;
    const params = new URLSearchParams({
      mode: plan === 'one-time' ? 'payment' : 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      client_reference_id: userId,
      'metadata[userId]': userId,
      'metadata[plan]': plan,
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/pricing?checkout=cancelled`,
    });
    if (plan === 'monthly' && introCoupon) params.set('discounts[0][coupon]', introCoupon);
    if (plan === 'one-time') {
      params.set('payment_intent_data[metadata][userId]', userId);
      params.set('payment_intent_data[metadata][plan]', plan);
    } else {
      params.set('subscription_data[metadata][userId]', userId);
      params.set('subscription_data[metadata][plan]', plan);
    }

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const result = await response.json() as { url?: string };
    if (!response.ok || !result.url || new URL(result.url).protocol !== 'https:') {
      logger.error('Stripe checkout session creation failed', { status: response.status, plan });
      return relativeRedirect('/pricing?billing=unavailable');
    }
    return NextResponse.redirect(result.url, 303);
  } catch (error) {
    logger.error('Stripe checkout error', { error: error instanceof Error ? error.message : String(error) });
    return relativeRedirect('/pricing?billing=unavailable');
  }
}
