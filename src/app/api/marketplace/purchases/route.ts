import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/db';
import { marketplaceListings, marketplacePurchases } from '@/db/schema/community';

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  try {
    const purchases = await db.select({
      id: marketplacePurchases.id,
      title: marketplaceListings.title,
      templateConfig: marketplaceListings.templateConfig,
      paidAt: marketplacePurchases.paidAt,
    }).from(marketplacePurchases)
      .innerJoin(marketplaceListings, eq(marketplaceListings.id, marketplacePurchases.listingId))
      .where(and(eq(marketplacePurchases.buyerUserId, userId), eq(marketplacePurchases.status, 'paid')))
      .orderBy(desc(marketplacePurchases.createdAt)).limit(100);
    return NextResponse.json({ purchases }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not load purchases.' }, { status: 503 });
  }
}
