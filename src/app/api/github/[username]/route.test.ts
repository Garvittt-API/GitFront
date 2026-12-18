import { describe, expect, it } from 'vitest';
import { GET } from './route';

describe('GET /api/github/[username]', () => {
  it('rejects invalid usernames before making upstream calls', async () => {
    const response = await GET(new Request('http://localhost/api/github/invalid%20name'), {
      params: Promise.resolve({ username: 'invalid name' }),
    });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: 'Invalid GitHub username' });
  });
});
