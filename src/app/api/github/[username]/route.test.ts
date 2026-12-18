import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRateLimits } from '@/lib/rate-limit';
import { GitHubNotFoundError } from '@/modules/github/types';
import { GET } from './route';

const mockFetchGitHubProfile = vi.fn();

vi.mock('@/modules/github/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/modules/github/client')>();
  return {
    ...actual,
    fetchGitHubProfile: (...args: unknown[]) => mockFetchGitHubProfile(...args),
  };
});

describe('GET /api/github/[username]', () => {
  beforeEach(() => {
    clearRateLimits();
    mockFetchGitHubProfile.mockReset();
  });

  it('rejects invalid usernames before making upstream calls', async () => {
    const response = await GET(new Request('http://localhost/api/github/invalid%20name'), {
      params: Promise.resolve({ username: 'invalid name' }),
    });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: 'Invalid GitHub username' });
  });

  it('enforces per-IP rate limiting (429 with Retry-After) after 60 requests', async () => {
    mockFetchGitHubProfile.mockRejectedValue(new GitHubNotFoundError('octocat'));

    for (let i = 0; i < 60; i++) {
      const res = await GET(new Request('http://localhost/api/github/octocat', {
        headers: { 'x-forwarded-for': '203.0.113.99' },
      }), { params: Promise.resolve({ username: 'octocat' }) });
      expect(res.status).toBe(404);
    }

    const blocked = await GET(new Request('http://localhost/api/github/octocat', {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    }), { params: Promise.resolve({ username: 'octocat' }) });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(blocked.headers.get('X-RateLimit-Remaining')).toBe('0');
  });
});
