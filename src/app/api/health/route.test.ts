import { describe, expect, it, vi, beforeEach } from 'vitest';

/**
 * Regression tests for the health route (Sourcery findings):
 * - Database outage must NOT leak the raw exception to the caller (no
 *   `databaseError` in the public response; details stay in server logs).
 * - A database outage must return a non-2xx (503) readiness status so
 *   orchestrators stop routing traffic; a healthy DB returns 200.
 */

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));

vi.mock('@/db', () => ({
  db: { execute },
}));

// Mock the logger so warn() calls don't pollute test output.
vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

vi.mock('@/lib/version', () => ({
  APP_VERSION: 'test-version',
}));

import { GET } from './route';

describe('health route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 and status ok when the database is reachable', async () => {
    execute.mockResolvedValue([{ n: 1 }]);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.components).toEqual({ database: 'up' });
    // No leaked DB error details on success.
    expect(body).not.toHaveProperty('databaseError');
  });

  it('returns 503 and status degraded when the database is down', async () => {
    execute.mockRejectedValue(new Error('connect ECONNREFUSED host:5432'));

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.status).toBe('degraded');
    expect(body.components).toEqual({ database: 'down' });
    // The raw database exception is NOT exposed to the caller.
    expect(body).not.toHaveProperty('databaseError');
    expect(JSON.stringify(body)).not.toContain('ECONNREFUSED');
    expect(JSON.stringify(body)).not.toContain('host:5432');
  });

  it('does not include databaseError even when the probe throws a non-Error', async () => {
    execute.mockRejectedValue('string-error-with-host-detail');

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body).not.toHaveProperty('databaseError');
    expect(JSON.stringify(body)).not.toContain('string-error-with-host-detail');
  });
});
