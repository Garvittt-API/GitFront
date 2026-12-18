/**
 * GitHub public API client (unauthenticated preview path).
 *
 * Reads the public profile for a username: profile, repositories, languages,
 * stars. No sign-in is required to preview (Gitskins parity). An optional
 * `GITHUB_TOKEN` (server-only) raises rate limits when configured; the app
 * works without it.
 *
 * Results are cached in-memory per username for a short TTL so repeated
 * previews don't hammer the API. Failures are typed:
 * - {@link GitHubNotFoundError} — user does not exist (404)
 * - {@link GitHubRateLimitError} — rate limit hit (403/429 with remaining 0)
 * - {@link GitHubUpstreamError} — any other upstream failure
 */
import {
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUpstreamError,
  type GitHubLanguageStat,
  type GitHubProfileData,
  type GitHubRepo,
} from './types';

const API_BASE = 'https://api.github.com';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_REPOS = 100; // page size for repo listing
const MAX_CACHE_ENTRIES = 1000;
const FETCH_TIMEOUT_MS = 8000;

interface CacheEntry {
  data: GitHubProfileData;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

/** GitHub username rules: 1–39 chars, alphanumeric + hyphens, no leading/trailing hyphen. */
export function isValidGitHubUsername(username: string): boolean {
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(username);
}

function getToken(): string | undefined {
  const token = process.env.GITHUB_TOKEN;
  return token && token.length > 0 ? token : undefined;
}

async function fetchJson<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'GitFront',
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    throw new GitHubUpstreamError(
      0,
      `Network error fetching GitHub API: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (response.status === 404) {
    throw new GitHubNotFoundError(path);
  }
  if (
    (response.status === 403 || response.status === 429) &&
    response.headers.get('x-ratelimit-remaining') === '0'
  ) {
    throw new GitHubRateLimitError(response.headers.get('x-ratelimit-reset'));
  }
  if (!response.ok) {
    throw new GitHubUpstreamError(
      response.status,
      `GitHub API error ${response.status} for ${path}`,
    );
  }
  return (await response.json()) as T;
}

interface RawUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
  twitter_username: string | null;
  company: string | null;
  followers: number;
  following: number;
  public_repos: number;
  public_gists: number;
  created_at: string;
}

interface RawRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  topics: string[];
  created_at: string;
  updated_at: string;
}

function toRepo(raw: RawRepo): GitHubRepo {
  return {
    id: raw.id,
    name: raw.name,
    fullName: raw.full_name,
    description: raw.description,
    htmlUrl: raw.html_url,
    homepage: raw.homepage,
    language: raw.language,
    stargazersCount: raw.stargazers_count,
    forksCount: raw.forks_count,
    fork: raw.fork,
    archived: raw.archived,
    topics: raw.topics ?? [],
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

function computeLanguages(repos: GitHubRepo[]): GitHubLanguageStat[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return [...counts.entries()]
    .map(([language, repoCount]) => ({
      language,
      percent: Math.round((repoCount / total) * 1000) / 10,
      repoCount,
    }))
    .sort((a, b) => b.repoCount - a.repoCount)
    .slice(0, 8);
}

/**
 * Fetch the public GitHub profile for `username` (cached for 5 minutes).
 * Throws a typed error on failure — callers map these to HTTP responses.
 */
export async function fetchGitHubProfile(username: string): Promise<GitHubProfileData> {
  const key = username.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  if (!isValidGitHubUsername(username)) {
    throw new GitHubNotFoundError(username);
  }

  let user: RawUser;
  try {
    user = await fetchJson<RawUser>(`/users/${encodeURIComponent(username)}`);
  } catch (error) {
    if (error instanceof GitHubNotFoundError) throw new GitHubNotFoundError(username);
    throw error;
  }

  const rawRepos = await fetchJson<RawRepo[]>(
    `/users/${encodeURIComponent(username)}/repos?per_page=${MAX_REPOS}&sort=updated`,
  );
  const repos = rawRepos.map(toRepo);
  const ownRepos = repos.filter((r) => !r.fork && !r.archived);
  const byStars = [...ownRepos].sort((a, b) => b.stargazersCount - a.stargazersCount);

  const data: GitHubProfileData = {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    location: user.location,
    blog: user.blog,
    email: user.email,
    twitterUsername: user.twitter_username,
    company: user.company,
    followers: user.followers,
    following: user.following,
    publicRepos: user.public_repos,
    publicGists: user.public_gists,
    totalStars: byStars.reduce((sum, r) => sum + r.stargazersCount, 0),
    totalForks: byStars.reduce((sum, r) => sum + r.forksCount, 0),
    topLanguages: computeLanguages(ownRepos),
    topRepos: byStars.slice(0, 6),
    repos: byStars,
    createdAt: user.created_at,
    fetchedAt: new Date().toISOString(),
  };

  if (!cache.has(key) && cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
}

/** Test helper: clear the in-memory cache. */
export function clearGitHubCache(): void {
  cache.clear();
}
