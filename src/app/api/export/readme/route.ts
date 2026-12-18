import { eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { getTemplate } from '@/modules/readme/templates';

const FREE_MONTHLY_EXPORT_LIMIT = 3;
const ExportSchema = z.strictObject({
  markdown: z.string().min(1).max(100_000),
  templateId: z.string().min(1).max(100),
});

function currentMonthKey(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in to export your README.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const rate = checkRateLimit('export:readme', userId, { limit: 20, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many export requests. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 110_000) return NextResponse.json({ error: 'Export payload is too large.' }, { status: 413 });
  const rawText = await request.text().catch(() => '');
  if (Buffer.byteLength(rawText, 'utf8') > 110_000) return NextResponse.json({ error: 'Export payload is too large.' }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(rawText); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const parsed = ExportSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid README export.' }, { status: 400 });
  const template = getTemplate(parsed.data.templateId);
  if (!template) return NextResponse.json({ error: 'Unknown README template.' }, { status: 400 });

  try {
    const entitlement = await db.transaction(async (tx) => {
      await tx.insert(billingAccounts).values({ userId }).onConflictDoNothing({ target: billingAccounts.userId });
      const [account] = await tx.select().from(billingAccounts)
        .where(eq(billingAccounts.userId, userId)).for('update').limit(1);
      if (!account) throw new Error('BILLING_ACCOUNT_MISSING');

      const now = new Date();
      const subscriptionValid = account.plan === 'pro' &&
        (account.subscriptionStatus === 'active' || account.subscriptionStatus === 'past_due') &&
        (!account.currentPeriodEnd || account.currentPeriodEnd > now);
      if (subscriptionValid) return { allowed: true as const, method: 'pro' as const };

      if (template.tier === 'pro') {
        if (account.oneTimeReadmeCredits === 0) {
          return { allowed: false as const, reason: 'pro-template' as const };
        }
        await tx.update(billingAccounts).set({
          oneTimeReadmeCredits: sql`${billingAccounts.oneTimeReadmeCredits} - 1`,
          updatedAt: now,
        }).where(eq(billingAccounts.userId, userId));
        return { allowed: true as const, method: 'credit' as const };
      }

      const month = currentMonthKey(now);
      const used = account.readmeExportMonth === month ? account.monthlyReadmeExports : 0;
      if (used >= FREE_MONTHLY_EXPORT_LIMIT) {
        if (account.oneTimeReadmeCredits === 0) {
          return { allowed: false as const, reason: 'monthly-limit' as const };
        }
        await tx.update(billingAccounts).set({
          oneTimeReadmeCredits: sql`${billingAccounts.oneTimeReadmeCredits} - 1`,
          updatedAt: now,
        }).where(eq(billingAccounts.userId, userId));
        return { allowed: true as const, method: 'credit' as const };
      }
      await tx.update(billingAccounts).set({
        monthlyReadmeExports: used + 1,
        readmeExportMonth: month,
        updatedAt: now,
      }).where(eq(billingAccounts.userId, userId));
      return { allowed: true as const, method: 'free' as const, remaining: FREE_MONTHLY_EXPORT_LIMIT - used - 1 };
    });

    if (!entitlement.allowed) {
      const message = entitlement.reason === 'pro-template'
        ? 'This template is a Pro design. Upgrade to Pro or purchase a one-time README export.'
        : 'You used all three free README exports for this month. Upgrade to Pro or purchase a one-time README export.';
      return NextResponse.json({ error: message, upgradeUrl: '/pricing' }, { status: 402 });
    }
    return new NextResponse(parsed.data.markdown, {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="README.md"',
        'Cache-Control': 'private, no-store',
        'X-GitFront-Export': entitlement.method,
        ...(entitlement.method === 'free' ? { 'X-GitFront-Exports-Remaining': String(entitlement.remaining) } : {}),
      },
    });
  } catch (error) {
    logger.error('README export could not be fulfilled', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Export service is unavailable.' }, { status: 503 });
  }
}
