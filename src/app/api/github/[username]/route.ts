import { NextResponse } from 'next/server';
import {
  fetchGitHubProfile,
  isValidGitHubUsername,
} from '@/modules/github/client';
import {
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUpstreamError,
} from '@/modules/github/types';
import { checkRateLimit, getClientIp, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

/**
 * GET /api/github/[username]
 *
 * Public GitHub profile import for preview (no sign-in required).
 * Returns the imported profile data (profile, repos, languages, stars).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;

  if (!isValidGitHubUsername(username)) {
    return NextResponse.json(
      { error: 'Invalid GitHub username' },
      { status: 400 },
    );
  }
  const rate = checkRateLimit('github:ip', getClientIp(request), { limit: 60, windowMs: 60_000 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many profile previews. Try again in a minute.' },
      { status: 429, headers: rateLimitHeaders(rate) },
    );
  }

  try {
    const data = await fetchGitHubProfile(username);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      return NextResponse.json(
        { error: `GitHub user not found: ${username}` },
        { status: 404 },
      );
    }
    if (error instanceof GitHubRateLimitError) {
      return NextResponse.json(
        {
          error: 'GitHub API rate limit exceeded. Try again shortly.',
          resetAt: error.resetAt,
        },
        { status: 429 },
      );
    }
    if (error instanceof GitHubUpstreamError) {
      logger.warn('GitHub import upstream failure', {
        username,
        status: error.status,
        message: error.message,
      });
      return NextResponse.json(
        { error: 'Could not reach GitHub. Try again shortly.' },
        { status: 502 },
      );
    }
    logger.error('GitHub import unexpected failure', {
      username,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: 'Unexpected error fetching GitHub profile' },
      { status: 500 },
    );
  }
}
