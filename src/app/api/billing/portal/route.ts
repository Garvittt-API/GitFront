import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return NextResponse.json({ error: 'Billing portal is not configured.' }, { status: 503 });

  try {
    const [account] = await db.select({ customerId: billingAccounts.stripeCustomerId })
      .from(billingAccounts).where(eq(billingAccounts.userId, userId)).limit(1);
    if (!account?.customerId) return NextResponse.json({ error: 'No Stripe customer is linked to this account.' }, { status: 404 });

    const appUrl = process.env.APP_URL ?? new URL(request.url).origin;
    const params = new URLSearchParams({ customer: account.customerId, return_url: `${appUrl}/dashboard` });
    const response = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    if (!response.ok) return NextResponse.json({ error: 'Could not open billing portal.' }, { status: 502 });
    const portal = await response.json() as { url?: string };
    if (!portal.url || new URL(portal.url).protocol !== 'https:') {
      return NextResponse.json({ error: 'Could not open billing portal.' }, { status: 502 });
    }
    return NextResponse.redirect(portal.url, 303);
  } catch (error) {
    logger.error('Stripe billing portal failed', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not open billing portal.' }, { status: 503 });
  }
}
