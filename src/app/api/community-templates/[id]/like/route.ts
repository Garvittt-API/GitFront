import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { communityTemplateLikes, communityTemplates } from '@/db/schema/community';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';

const IdSchema = z.uuid();

async function updateLike(request: Request, context: { params: Promise<{ id: string }> }, liked: boolean) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required to like templates.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const rate = checkRateLimit('community:like', userId, { limit: 60, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many like requests. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }

  const { id } = await context.params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
  const [template] = await db.select({ id: communityTemplates.id }).from(communityTemplates)
    .where(and(eq(communityTemplates.id, id), eq(communityTemplates.status, 'published'))).limit(1);
  if (!template) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });

  if (liked) {
    await db.insert(communityTemplateLikes).values({ templateId: id, userId }).onConflictDoNothing({
      target: [communityTemplateLikes.templateId, communityTemplateLikes.userId],
    });
  } else {
    await db.delete(communityTemplateLikes).where(and(
      eq(communityTemplateLikes.templateId, id),
      eq(communityTemplateLikes.userId, userId),
    ));
  }

  const [count] = await db.select({ likes: sql<number>`count(*)::int` })
    .from(communityTemplateLikes).where(eq(communityTemplateLikes.templateId, id));
  return NextResponse.json({ id, liked, likes: count?.likes ?? 0 });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  return updateLike(request, context, true);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return updateLike(request, context, false);
}
