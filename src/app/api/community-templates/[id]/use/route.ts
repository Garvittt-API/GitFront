import { and, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { communityTemplates } from '@/db/schema/community';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { logger } from '@/lib/logger';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to use this template.' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
  try {
    const [template] = await db.update(communityTemplates).set({
      useCount: sql`${communityTemplates.useCount} + 1`,
      updatedAt: new Date(),
    }).where(and(eq(communityTemplates.id, id), eq(communityTemplates.status, 'published'))).returning({
      id: communityTemplates.id,
      markdown: communityTemplates.markdown,
      title: communityTemplates.title,
      status: communityTemplates.status,
    });
    if (!template || template.status !== 'published') return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
    return NextResponse.json({ id: template.id, title: template.title, markdown: template.markdown });
  } catch (error) {
    logger.error('Could not apply community template', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not load this template.' }, { status: 503 });
  }
}
