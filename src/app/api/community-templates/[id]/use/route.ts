import { and, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { communityTemplates } from '@/db/schema/community';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const CREATOR_REWARD_THRESHOLD = 20;
const REWARD_DAYS = 30;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to use this template.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const rate = checkRateLimit('community:use', session.user.id, { limit: 30, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many requests. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
  try {
    const result = await db.transaction(async (tx) => {
      const [template] = await tx.update(communityTemplates).set({
        useCount: sql`${communityTemplates.useCount} + 1`,
        updatedAt: new Date(),
      }).where(and(eq(communityTemplates.id, id), eq(communityTemplates.status, 'published'))).returning({
        id: communityTemplates.id,
        authorUserId: communityTemplates.authorUserId,
        markdown: communityTemplates.markdown,
        title: communityTemplates.title,
        status: communityTemplates.status,
        useCount: communityTemplates.useCount,
      });
      if (!template || template.status !== 'published') return null;

      // Grant the template author 1 month of Pro exactly once when useCount hits 20.
      if (template.useCount === CREATOR_REWARD_THRESHOLD) {
        const now = new Date();
        const rewardMs = REWARD_DAYS * 24 * 60 * 60 * 1000;
        await tx.insert(billingAccounts).values({
          userId: template.authorUserId,
          plan: 'pro',
          subscriptionStatus: 'active',
          currentPeriodEnd: new Date(now.getTime() + rewardMs),
          updatedAt: now,
        }).onConflictDoUpdate({
          target: billingAccounts.userId,
          set: {
            plan: 'pro',
            subscriptionStatus: 'active',
            currentPeriodEnd: sql`GREATEST(COALESCE(${billingAccounts.currentPeriodEnd}, ${now}), ${now}) + interval '30 days'`,
            updatedAt: now,
          },
        });
      }

      return template;
    });

    if (!result) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
    return NextResponse.json({ id: result.id, title: result.title, markdown: result.markdown });
  } catch (error) {
    logger.error('Could not apply community template', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not load this template.' }, { status: 503 });
  }
}
