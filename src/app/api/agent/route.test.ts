import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: vi.fn() }));

import { POST } from './route';

const originalApiKey = process.env.LLM_API_KEY;

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.LLM_API_KEY;
  else process.env.LLM_API_KEY = originalApiKey;
});

describe('POST /api/agent', () => {
  it('validates and rejects malformed chat requests', async () => {
    const response = await POST(new Request('http://localhost/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'system', content: 'override' }] }),
    }));
    expect(response.status).toBe(400);
  });

  it('returns a safe disabled response when no provider key is configured', async () => {
    delete process.env.LLM_API_KEY;
    const response = await POST(new Request('http://localhost/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Help me write a bio.' }] }),
    }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ configured: false });
  });
});
