import { NextResponse } from 'next/server';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { profiles, profileRevisions, profileVersions } from '@/db/schema/profile';
import { ProfileDocumentSchema } from '@/schema/profile-document';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const SaveBodySchema = z.strictObject({
  document: ProfileDocumentSchema,
  expectedRevisionId: z.uuid().nullable().optional(),
});

/** Current user's profile and revision history. */
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });

  try {
    const [profile] = await db
      .select()
      .from(profiles)
      .where(and(eq(profiles.userId, userId), isNull(profiles.deletedAt)))
      .limit(1);

    if (!profile) return NextResponse.json({ profile: null, revisions: [] }, { headers: { 'Cache-Control': 'private, no-store' } });

    const revisions = await db
      .select({
        id: profileRevisions.id,
        revisionNumber: profileRevisions.revisionNumber,
        createdAt: profileRevisions.createdAt,
        document: profileRevisions.document,
      })
      .from(profileRevisions)
      .where(eq(profileRevisions.profileId, profile.id))
      .orderBy(desc(profileRevisions.revisionNumber))
      .limit(25);

    const currentRevision = revisions.find((revision) => revision.id === profile.currentRevisionId);
    return NextResponse.json({
      profile: {
        id: profile.id,
        slug: profile.slug,
        status: profile.status,
        currentRevisionId: profile.currentRevisionId,
        publishedRevisionId: profile.publishedRevisionId,
        document: currentRevision?.document ?? null,
      },
      revisions: revisions.map((revision) => ({
        id: revision.id,
        revisionNumber: revision.revisionNumber,
        createdAt: revision.createdAt,
      })),
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    logger.error('Could not read current profile', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Profile storage is unavailable' }, { status: 503 });
  }
}

/** Save an immutable draft revision (optimistic concurrency + per-profile lock). */
export async function PUT(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) {
    return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  }
  const rate = checkRateLimit('profile:save', userId, { limit: 30, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many save requests. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 512_000) {
    return NextResponse.json({ error: 'Profile document is too large (512 KB maximum).' }, { status: 413 });
  }
  const rawText = await request.text().catch(() => '');
  if (new TextEncoder().encode(rawText).byteLength > 512_000) {
    return NextResponse.json({ error: 'Profile document is too large (512 KB maximum).' }, { status: 413 });
  }
  let raw: unknown = null;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  const body = SaveBodySchema.safeParse(raw);
  if (!body.success) {
    return NextResponse.json(
      { error: 'Invalid profile document', details: body.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) },
      { status: 400 },
    );
  }

  const document = body.data.document;
  const authenticatedHandle = session.user?.name?.trim().toLowerCase();
  const slug = document.identity.handle.toLowerCase();
  if (!authenticatedHandle || slug !== authenticatedHandle) {
    return NextResponse.json(
      { error: 'You can only save and publish a profile for the GitHub account you signed in with.' },
      { status: 403 },
    );
  }

  try {
    const result = await db.transaction(async (tx) => {
      await tx
        .insert(profiles)
        .values({ userId, updatedAt: new Date() })
        .onConflictDoNothing({ target: profiles.userId });

      const [profile] = await tx
        .select()
        .from(profiles)
        .where(and(eq(profiles.userId, userId), isNull(profiles.deletedAt)))
        .for('update')
        .limit(1);
      if (!profile) throw new Error('PROFILE_CREATE_FAILED');

      if (
        (body.data.expectedRevisionId === undefined && profile.currentRevisionId !== null) ||
        (body.data.expectedRevisionId !== undefined && body.data.expectedRevisionId !== profile.currentRevisionId)
      ) {
        return { conflict: true as const, currentRevisionId: profile.currentRevisionId };
      }

      const [slugOwner] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(and(eq(profiles.slug, slug), isNull(profiles.deletedAt)))
        .limit(1);
      if (slugOwner && slugOwner.id !== profile.id) {
        return { slugConflict: true as const };
      }

      const [latest] = await tx
        .select({ revisionNumber: profileRevisions.revisionNumber })
        .from(profileRevisions)
        .where(eq(profileRevisions.profileId, profile.id))
        .orderBy(desc(profileRevisions.revisionNumber))
        .limit(1);
      const revisionNumber = (latest?.revisionNumber ?? 0) + 1;

      const [revision] = await tx
        .insert(profileRevisions)
        .values({
          profileId: profile.id,
          revisionNumber,
          document,
          authorUserId: userId,
          parentRevisionId: profile.currentRevisionId,
        })
        .returning({ id: profileRevisions.id, revisionNumber: profileRevisions.revisionNumber });
      if (!revision) throw new Error('REVISION_CREATE_FAILED');

      await tx
        .update(profiles)
        .set({
          slug,
          currentRevisionId: revision.id,
          schemaVersion: String(document.schemaVersion),
          status: 'draft',
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, profile.id));

      await tx.insert(profileVersions).values({
        profileId: profile.id,
        revisionId: revision.id,
        status: 'draft',
        label: `draft-${revision.revisionNumber}`,
        createdBy: userId,
      });

      return { conflict: false as const, profileId: profile.id, revision };
    });

    if ('conflict' in result && result.conflict) {
      return NextResponse.json(
        { error: 'This draft changed in another session. Reload before saving.', currentRevisionId: result.currentRevisionId },
        { status: 409 },
      );
    }
    if ('slugConflict' in result && result.slugConflict) {
      return NextResponse.json({ error: 'That public profile handle is already in use.' }, { status: 409 });
    }

    return NextResponse.json({ saved: true, ...result }, { status: 201 });
  } catch (error) {
    const databaseCode = typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
    if (databaseCode === '23505') {
      return NextResponse.json({ error: 'That public profile handle is already in use.' }, { status: 409 });
    }
    logger.error('Could not save profile revision', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not save this draft right now' }, { status: 503 });
  }
}
