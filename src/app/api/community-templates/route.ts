import { NextResponse } from 'next/server';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { communityTemplateLikes, communityTemplates } from '@/db/schema/community';
import { users } from '@/db/schema/auth';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const DANGEROUS_MARKDOWN_PATTERN = /<\s*(script|iframe|object|embed)\b|on[a-z]+\s*=|javascript:/i;

const SubmitSchema = z.strictObject({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).default(''),
  markdown: z
    .string()
    .trim()
    .min(20)
    .max(20_000)
    .refine((val) => !DANGEROUS_MARKDOWN_PATTERN.test(val), 'Template markdown contains disallowed HTML or script content.'),
});

export async function GET() {
  try {
    const session = await auth().catch(() => null);
    const currentUserId = session?.user?.id ?? null;
    const rows = await db
      .select({
        id: communityTemplates.id,
        title: communityTemplates.title,
        slug: communityTemplates.slug,
        description: communityTemplates.description,
        markdown: communityTemplates.markdown,
        useCount: communityTemplates.useCount,
        createdAt: communityTemplates.createdAt,
        authorUserId: communityTemplates.authorUserId,
        authorName: users.name,
        likes: sql<number>`count(${communityTemplateLikes.id})::int`,
        liked: sql<boolean>`coalesce(bool_or(${communityTemplateLikes.userId} = ${currentUserId}), false)`,
      })
      .from(communityTemplates)
      .innerJoin(users, eq(users.id, communityTemplates.authorUserId))
      .leftJoin(communityTemplateLikes, eq(communityTemplateLikes.templateId, communityTemplates.id))
      .where(eq(communityTemplates.status, 'published'))
      .groupBy(communityTemplates.id, users.name)
      .orderBy(desc(sql`count(${communityTemplateLikes.id})`), desc(communityTemplates.createdAt))
      .limit(100);
    return NextResponse.json({ templates: rows }, { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' } });
  } catch (error) {
    logger.error('Could not list community templates', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Community gallery is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required to submit a template.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const rate = checkRateLimit('community:submit', userId, { limit: 10, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many template submissions. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 24_000) return NextResponse.json({ error: 'Template is too large.' }, { status: 413 });
  const rawText = await request.text().catch(() => '');
  if (Buffer.byteLength(rawText, 'utf8') > 24_000) return NextResponse.json({ error: 'Template is too large.' }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(rawText); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const [pending] = await db.select({ total: count() }).from(communityTemplates).where(and(
    eq(communityTemplates.authorUserId, userId),
    eq(communityTemplates.status, 'pending'),
  ));
  if ((pending?.total ?? 0) >= 5) {
    return NextResponse.json({ error: 'You already have five submissions awaiting review.' }, { status: 429 });
  }
  const parsed = SubmitSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid template submission.' }, { status: 400 });

  const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120)}-${crypto.randomUUID().slice(0, 8)}`;
  try {
    const [created] = await db.insert(communityTemplates).values({
      authorUserId: userId,
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      markdown: parsed.data.markdown,
      status: 'pending',
    }).returning({ id: communityTemplates.id, title: communityTemplates.title, status: communityTemplates.status });
    return NextResponse.json({ template: created, message: 'Submitted for moderation.' }, { status: 201 });
  } catch (error) {
    logger.error('Could not submit community template', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not submit this template right now.' }, { status: 503 });
  }
}
