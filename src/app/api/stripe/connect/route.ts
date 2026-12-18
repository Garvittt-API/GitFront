import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { stripeConnectedAccounts } from '@/db/schema/stripe-connect';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { logger } from '@/lib/logger';

async function stripePost(path: string, secret: string, params: URLSearchParams) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });
  const data = await response.json() as { id?: string; url?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message ?? `Stripe API failed: ${response.status}`);
  return data;
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const secret = process.env.STRIPE_SECRET_KEY;
  const country = process.env.STRIPE_CONNECT_COUNTRY?.toUpperCase();
  if (!secret || !country || !/^[A-Z]{2}$/.test(country)) {
    return NextResponse.json({ error: 'Marketplace payouts are not configured for this platform country.' }, { status: 503 });
  }

  try {
    let [account] = await db.select().from(stripeConnectedAccounts)
      .where(eq(stripeConnectedAccounts.userId, userId)).limit(1);
    if (!account) {
      const params = new URLSearchParams({
        type: 'express',
        country,
        'capabilities[transfers][requested]': 'true',
      });
      if (session.user?.email) params.set('email', session.user.email);
      const created = await stripePost('accounts', secret, params);
      if (!created.id) throw new Error('Stripe did not return a connected account ID');
      const [stored] = await db.insert(stripeConnectedAccounts).values({ userId, accountId: created.id })
        .onConflictDoNothing({ target: stripeConnectedAccounts.userId }).returning();
      account = stored ?? (await db.select().from(stripeConnectedAccounts).where(eq(stripeConnectedAccounts.userId, userId)).limit(1))[0];
    }
    if (!account) throw new Error('Could not store Stripe connected account');
    if (account.payoutsEnabled && account.chargesEnabled) {
      return NextResponse.json({ connected: true, payoutsEnabled: true });
    }

    const appUrl = process.env.APP_URL ?? new URL(request.url).origin;
    const link = await stripePost('account_links', secret, new URLSearchParams({
      account: account.accountId,
      refresh_url: `${appUrl}/dashboard?connect=refresh`,
      return_url: `${appUrl}/dashboard?connect=complete`,
      type: 'account_onboarding',
    }));
    if (!link.url || new URL(link.url).protocol !== 'https:') throw new Error('Stripe returned an invalid onboarding URL');
    return NextResponse.redirect(link.url, 303);
  } catch (error) {
    logger.error('Stripe Connect onboarding failed', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not start seller payout onboarding.' }, { status: 502 });
  }
}
