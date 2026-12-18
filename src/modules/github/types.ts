/**
 * GitHub public-profile data model.
 *
 * This is the *imported* view of a developer: facts read from the public
 * GitHub API. It is stored separately from user-authored content (see
 * `docs/architecture/GITHUB_INTEGRATION.md`) and never silently overwrites
 * the canonical `ProfileDocument`.
 */

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  fork: boolean;
  archived: boolean;
  topics: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GitHubLanguageStat {
  language: string;
  /** Share of the user's public repos (0–100). */
  percent: number;
  /** Number of public repos primarily in this language. */
  repoCount: number;
}

export interface GitHubProfileData {
  login: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  email: string | null;
  twitterUsername: string | null;
  company: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  publicGists: number;
  totalStars: number;
  totalForks: number;
  /** Top languages by repo count, descending. */
  topLanguages: GitHubLanguageStat[];
  /** Top repos by stars, descending (non-fork, non-archived). */
  topRepos: GitHubRepo[];
  /** All public repos (capped), sorted by stars desc. */
  repos: GitHubRepo[];
  createdAt: string;
  fetchedAt: string;
}

export class GitHubNotFoundError extends Error {
  constructor(public readonly username: string) {
    super(`GitHub user not found: ${username}`);
    this.name = 'GitHubNotFoundError';
  }
}

export class GitHubRateLimitError extends Error {
  constructor(public readonly resetAt: string | null) {
    super('GitHub API rate limit exceeded');
    this.name = 'GitHubRateLimitError';
  }
}

export class GitHubUpstreamError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'GitHubUpstreamError';
  }
}
