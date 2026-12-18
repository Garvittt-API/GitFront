import { describe, expect, it, vi, beforeEach } from 'vitest';
import { clearRateLimits } from '@/lib/rate-limit';
import { GET } from './route';
import { GitHubNotFoundError, type GitHubProfileData } from '@/modules/github/types';

const mockFetchGitHubProfile = vi.fn();

vi.mock('@/modules/github/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/modules/github/client')>();
  return {
    ...actual,
    fetchGitHubProfile: (...args: unknown[]) => mockFetchGitHubProfile(...args),
  };
});

const SAMPLE_GH: GitHubProfileData = {
  login: 'octocat',
  name: 'The <Octocat>',
  avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
  bio: 'Building & shipping "cool" tools',
  location: 'San Francisco',
  blog: null,
  email: null,
  twitterUsername: null,
  company: null,
  followers: 1500,
  following: 10,
  publicRepos: 42,
  publicGists: 3,
  totalStars: 820,
  totalForks: 120,
  topLanguages: [
    { language: 'TypeScript', percent: 60, repoCount: 25 },
    { language: 'Go', percent: 40, repoCount: 17 },
  ],
  topRepos: [],
  repos: [],
  createdAt: '2020-01-01T00:00:00Z',
  fetchedAt: '2025-01-01T00:00:00Z',
};

describe('GET /api/card/[username]', () => {
  beforeEach(() => {
    clearRateLimits();
    mockFetchGitHubProfile.mockReset();
  });

  it('returns an XML-escaped SVG stats card', async () => {
    mockFetchGitHubProfile.mockResolvedValueOnce(SAMPLE_GH);
    const res = await GET(new Request('http://localhost:3000/api/card/octocat?type=stats&theme=dracula'), {
      params: Promise.resolve({ username: 'octocat' }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('image/svg+xml');
    const body = await res.text();
    expect(body).toContain('<svg');
    expect(body).toContain('The &lt;Octocat&gt;');
    expect(body).toContain('#282a36');
  });

  it('supports languages, devcard, and game card types', async () => {
    for (const type of ['languages', 'devcard', 'game']) {
      mockFetchGitHubProfile.mockResolvedValueOnce(SAMPLE_GH);
      const res = await GET(new Request(`http://localhost:3000/api/card/octocat?type=${type}&theme=cyberpunk`), {
        params: Promise.resolve({ username: 'octocat' }),
      });
      expect(res.status).toBe(200);
      const body = await res.text();
      expect(body).toContain('<svg');
      expect(body).toContain('#0f0524');
    }
  });

  it('returns 400 SVG for invalid usernames', async () => {
    const res = await GET(new Request('http://localhost:3000/api/card/bad--name!'), {
      params: Promise.resolve({ username: 'bad--name!' }),
    });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('Invalid GitHub username');
  });

  it('returns 404 SVG when GitHub user is not found', async () => {
    mockFetchGitHubProfile.mockRejectedValueOnce(new GitHubNotFoundError('missing-user'));
    const res = await GET(new Request('http://localhost:3000/api/card/missing-user'), {
      params: Promise.resolve({ username: 'missing-user' }),
    });
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('not found');
  });

  it('escapes XSS payloads in profile fields and enforces per-IP rate limits', async () => {
    const xssProfile = {
      ...SAMPLE_GH,
      name: '<script>alert(1)</script>',
      bio: '"><svg onload=alert(1)>',
    };
    mockFetchGitHubProfile.mockResolvedValueOnce(xssProfile);
    const xssRes = await GET(new Request('http://localhost:3000/api/card/octocat?type=devcard', {
      headers: { 'x-forwarded-for': '198.51.100.5' },
    }), { params: Promise.resolve({ username: 'octocat' }) });
    const xssBody = await xssRes.text();
    expect(xssBody).not.toContain('<script>');
    expect(xssBody).not.toContain('<svg onload');

    for (let i = 1; i < 120; i++) {
      mockFetchGitHubProfile.mockResolvedValueOnce(SAMPLE_GH);
      const ok = await GET(new Request('http://localhost:3000/api/card/octocat', {
        headers: { 'x-forwarded-for': '198.51.100.5' },
      }), { params: Promise.resolve({ username: 'octocat' }) });
      expect(ok.status).toBe(200);
    }

    const blocked = await GET(new Request('http://localhost:3000/api/card/octocat', {
      headers: { 'x-forwarded-for': '198.51.100.5' },
    }), { params: Promise.resolve({ username: 'octocat' }) });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
  });
});
