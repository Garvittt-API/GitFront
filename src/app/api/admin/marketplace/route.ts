import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { marketplaceListings } from '@/db/schema/community';
import { users } from '@/db/schema/auth';
import { isAdminLogin } from '@/lib/admin';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { logger } from '@/lib/logger';

export async function GET() {
  const session = await auth();
  if (!isAdminLogin(session?.user?.name)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const listings = await db.select({
      id: marketplaceListings.id,
      title: marketplaceListings.title,
      description: marketplaceListings.description,
      templateConfig: marketplaceListings.templateConfig,
      status: marketplaceListings.status,
      author: users.name,
      createdAt: marketplaceListings.createdAt,
    }).from(marketplaceListings)
      .innerJoin(users, eq(users.id, marketplaceListings.authorUserId))
      .where(eq(marketplaceListings.status, 'draft'))
      .orderBy(asc(marketplaceListings.createdAt)).limit(100);
    return NextResponse.json({ listings }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.error('Could not load marketplace review queue', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Marketplace review queue unavailable.' }, { status: 503 });
  }
}

const ReviewSchema = z.strictObject({ status: z.enum(['published', 'archived']) });

export async function PATCH(request: Request) {
  const session = await auth();
  if (!isAdminLogin(session?.user?.name)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
  const parsed = ReviewSchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ error: 'Invalid review request.' }, { status: 400 });
  try {
    const [listing] = await db.update(marketplaceListings).set({
      status: parsed.data.status,
      updatedAt: new Date(),
      publishedAt: parsed.data.status === 'published' ? new Date() : null,
    }).where(eq(marketplaceListings.id, id.data)).returning({ id: marketplaceListings.id, status: marketplaceListings.status });
    if (!listing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    return NextResponse.json(listing);
  } catch (error) {
    logger.error('Could not moderate marketplace listing', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not review this listing.' }, { status: 503 });
  }
}
