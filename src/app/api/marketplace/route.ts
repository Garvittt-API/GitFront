import { NextResponse } from 'next/server';
import { and, count, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { marketplaceListings } from '@/db/schema/community';
import { stripeConnectedAccounts } from '@/db/schema/stripe-connect';
import { users } from '@/db/schema/auth';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const ListingSchema = z.strictObject({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(1000),
  templateId: z.string().refine((id) => PORTFOLIO_TEMPLATES.some((template) => template.id === id), 'Choose a built-in portfolio system.'),
  priceCents: z.number().int().min(0).max(99_900),
});

export async function GET() {
  try {
    const listings = await db.select({
      id: marketplaceListings.id,
      title: marketplaceListings.title,
      slug: marketplaceListings.slug,
      description: marketplaceListings.description,
      templateConfig: marketplaceListings.templateConfig,
      priceCents: marketplaceListings.priceCents,
      currency: marketplaceListings.currency,
      salesCount: marketplaceListings.salesCount,
      author: users.name,
      createdAt: marketplaceListings.createdAt,
    }).from(marketplaceListings)
      .innerJoin(users, eq(users.id, marketplaceListings.authorUserId))
      .where(eq(marketplaceListings.status, 'published'))
      .orderBy(desc(marketplaceListings.createdAt)).limit(100);
    return NextResponse.json({ listings }, { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=120' } });
  } catch (error) {
    logger.error('Could not load marketplace listings', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Marketplace is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required to list a template.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const rate = checkRateLimit('marketplace:create', userId, { limit: 10, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many listing submissions. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 12_000) return NextResponse.json({ error: 'Listing request is too large.' }, { status: 413 });
  const rawText = await request.text().catch(() => '');
  if (Buffer.byteLength(rawText, 'utf8') > 12_000) return NextResponse.json({ error: 'Listing request is too large.' }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(rawText); } catch { return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }); }
  const parsed = ListingSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid marketplace listing.' }, { status: 400 });
  if (parsed.data.priceCents > 0) {
    const [payoutAccount] = await db.select({ payoutsEnabled: stripeConnectedAccounts.payoutsEnabled, chargesEnabled: stripeConnectedAccounts.chargesEnabled })
      .from(stripeConnectedAccounts).where(eq(stripeConnectedAccounts.userId, userId)).limit(1);
    if (!payoutAccount?.payoutsEnabled || !payoutAccount.chargesEnabled) {
      return NextResponse.json({ error: 'Complete Stripe seller payout onboarding before submitting a paid listing.' }, { status: 409 });
    }
  }
  const [pending] = await db.select({ total: count() }).from(marketplaceListings).where(and(
    eq(marketplaceListings.authorUserId, userId),
    eq(marketplaceListings.status, 'draft'),
  ));
  if ((pending?.total ?? 0) >= 5) return NextResponse.json({ error: 'You already have five listings awaiting review.' }, { status: 429 });

  const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120)}-${crypto.randomUUID().slice(0, 8)}`;
  try {
    const [created] = await db.insert(marketplaceListings).values({
      authorUserId: userId,
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      templateConfig: { templateId: parsed.data.templateId },
      priceCents: parsed.data.priceCents,
      currency: 'USD',
      status: 'draft',
    }).returning({ id: marketplaceListings.id, title: marketplaceListings.title, status: marketplaceListings.status });
    return NextResponse.json({
      listing: created,
      message: parsed.data.priceCents > 0 ? 'Paid listing submitted for review.' : 'Free listing submitted for review.',
    }, { status: 201 });
  } catch (error) {
    logger.error('Could not create marketplace listing', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not submit this listing.' }, { status: 503 });
  }
}
