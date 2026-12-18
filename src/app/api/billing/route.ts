import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { logger } from '@/lib/logger';

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  try {
    const [account] = await db.select({
      plan: billingAccounts.plan,
      subscriptionStatus: billingAccounts.subscriptionStatus,
      billingInterval: billingAccounts.billingInterval,
      currentPeriodEnd: billingAccounts.currentPeriodEnd,
      cancelAtPeriodEnd: billingAccounts.cancelAtPeriodEnd,
      oneTimeReadmeCredits: billingAccounts.oneTimeReadmeCredits,
    }).from(billingAccounts).where(eq(billingAccounts.userId, userId)).limit(1);
    return NextResponse.json({
      plan: account?.plan ?? 'free',
      subscriptionStatus: account?.subscriptionStatus ?? 'free',
      billingInterval: account?.billingInterval ?? null,
      currentPeriodEnd: account?.currentPeriodEnd ?? null,
      cancelAtPeriodEnd: account?.cancelAtPeriodEnd ?? false,
      oneTimeReadmeCredits: account?.oneTimeReadmeCredits ?? 0,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.error('Could not load billing entitlements', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Billing information is temporarily unavailable.' }, { status: 503 });
  }
}
