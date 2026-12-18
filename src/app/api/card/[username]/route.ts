import { NextResponse } from 'next/server';
import { fetchGitHubProfile, isValidGitHubUsername } from '@/modules/github/client';
import { GitHubNotFoundError } from '@/modules/github/types';
import { checkRateLimit, getClientIp, rateLimitHeaders } from '@/lib/rate-limit';
import {
  renderCardSvg,
  renderFallbackCardSvg,
  resolveCardTheme,
  resolveCardType,
} from '@/modules/cards/svg';

const SVG_HEADERS = {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
  'X-Content-Type-Options': 'nosniff',
};

/**
 * GET /api/card/[username]?type=stats|languages|devcard|game&theme=dracula|matrix|ocean|...
 *
 * Returns a self-hosted live SVG widget for embedding in GitHub READMEs.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const url = new URL(request.url);
  const type = resolveCardType(url.searchParams.get('type'));
  const theme = resolveCardTheme(url.searchParams.get('theme'));

  const rate = checkRateLimit('card:ip', getClientIp(request), { limit: 120, windowMs: 60_000 });
  if (!rate.allowed) {
    return new NextResponse(
      renderFallbackCardSvg('Rate limit exceeded. Try again shortly.', theme.id),
      { status: 429, headers: { ...SVG_HEADERS, ...rateLimitHeaders(rate) } },
    );
  }

  if (!isValidGitHubUsername(username)) {
    return new NextResponse(
      renderFallbackCardSvg('Invalid GitHub username.', theme.id),
      { status: 400, headers: SVG_HEADERS },
    );
  }

  try {
    const gh = await fetchGitHubProfile(username);
    const svg = renderCardSvg(gh, { type, theme: theme.id });
    return new NextResponse(svg, { headers: SVG_HEADERS });
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      return new NextResponse(
        renderFallbackCardSvg(`GitHub user "${username}" not found.`, theme.id),
        { status: 404, headers: SVG_HEADERS },
      );
    }
    return new NextResponse(
      renderFallbackCardSvg('GitHub stats temporarily unavailable.', theme.id),
      { status: 200, headers: SVG_HEADERS },
    );
  }
}
