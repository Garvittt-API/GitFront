import { NextResponse } from 'next/server';
import { and, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/auth';
import { db } from '@/db';
import { profiles, profileRevisions, profileVersions } from '@/db/schema/profile';
import { isTrustedMutationOrigin } from '@/lib/api-security';
import { checkRateLimit, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const PublishBodySchema = z.strictObject({ published: z.boolean() });

/** Publish/unpublish the current immutable revision at /p/[handle]. */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  if (!isTrustedMutationOrigin(request)) {
    return NextResponse.json({ error: 'Untrusted origin' }, { status: 403 });
  }
  const rate = checkRateLimit('profile:publish', userId, { limit: 20, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many publish requests. Try again shortly.' }, { status: 429, headers: rateLimitHeaders(rate) });
  }
  const parsed = PublishBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid publish request' }, { status: 400 });

  try {
    const result = await db.transaction(async (tx) => {
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(and(eq(profiles.userId, userId), isNull(profiles.deletedAt)))
        .for('update')
        .limit(1);
      if (!profile || !profile.currentRevisionId) return { missing: true as const };
      if (profile.slug?.toLowerCase() !== session.user?.name?.trim().toLowerCase()) {
        return { forbidden: true as const };
      }

      if (!parsed.data.published) {
        await tx.update(profiles).set({ status: 'draft', publishedRevisionId: null, updatedAt: new Date() })
          .where(eq(profiles.id, profile.id));
        return { published: false as const, slug: profile.slug };
      }

      const [revision] = await tx
        .select({ id: profileRevisions.id, revisionNumber: profileRevisions.revisionNumber })
        .from(profileRevisions)
        .where(and(eq(profileRevisions.id, profile.currentRevisionId), eq(profileRevisions.profileId, profile.id)))
        .limit(1);
      if (!revision) return { missing: true as const };

      await tx.update(profiles).set({
        status: 'published',
        publishedRevisionId: revision.id,
        updatedAt: new Date(),
      }).where(eq(profiles.id, profile.id));

      await tx.insert(profileVersions).values({
        profileId: profile.id,
        revisionId: revision.id,
        status: 'published',
        label: `published-${revision.revisionNumber}`,
        createdBy: userId,
      }).onConflictDoUpdate({
        target: [profileVersions.profileId, profileVersions.label],
        set: { revisionId: revision.id, status: 'published', createdBy: userId },
      });

      return { published: true as const, slug: profile.slug };
    });

    if ('missing' in result && result.missing) {
      return NextResponse.json({ error: 'Save a draft before publishing.' }, { status: 409 });
    }
    if ('forbidden' in result && result.forbidden) {
      return NextResponse.json({ error: 'This profile handle does not match your signed-in GitHub account.' }, { status: 403 });
    }
    return NextResponse.json({ ...result, url: result.slug ? `/p/${encodeURIComponent(result.slug)}` : null });
  } catch (error) {
    logger.error('Could not publish profile revision', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Could not publish this profile right now' }, { status: 503 });
  }
}
