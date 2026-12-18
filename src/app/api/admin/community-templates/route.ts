import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { communityTemplates } from '@/db/schema/community';
import { users } from '@/db/schema/auth';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { logger } from '@/lib/logger';
import { isAdminLogin } from '@/lib/admin';

export async function GET() {
  const session = await auth();
  if (!isAdminLogin(session?.user?.name)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const submissions = await db.select({
      id: communityTemplates.id,
      title: communityTemplates.title,
      slug: communityTemplates.slug,
      description: communityTemplates.description,
      markdown: communityTemplates.markdown,
      status: communityTemplates.status,
      createdAt: communityTemplates.createdAt,
      author: users.name,
    }).from(communityTemplates)
      .innerJoin(users, eq(users.id, communityTemplates.authorUserId))
      .where(eq(communityTemplates.status, 'pending'))
      .orderBy(asc(communityTemplates.createdAt)).limit(100);
    return NextResponse.json({ submissions }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.error('Could not load moderation queue', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Moderation queue is unavailable.' }, { status: 503 });
  }
}

const ReviewSchema = z.strictObject({ status: z.enum(['published', 'rejected']) });

export async function PATCH(request: Request) {
  const session = await auth();
  if (!isAdminLogin(session?.user?.name)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });

  const raw = await request.json().catch(() => null);
  const parsed = ReviewSchema.safeParse(raw);
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if (!parsed.success || !id.success) return NextResponse.json({ error: 'Invalid moderation request.' }, { status: 400 });

  try {
    const [updated] = await db.update(communityTemplates).set({
      status: parsed.data.status,
      updatedAt: new Date(),
      publishedAt: parsed.data.status === 'published' ? new Date() : null,
    }).where(eq(communityTemplates.id, id.data)).returning({ id: communityTemplates.id, status: communityTemplates.status });
    if (!updated) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    logger.error('Could not review community template', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not review this submission.' }, { status: 503 });
  }
}
