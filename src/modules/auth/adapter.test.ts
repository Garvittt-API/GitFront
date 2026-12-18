import { createHash } from 'node:crypto';
import { describe, expect, it, vi, beforeEach } from 'vitest';

/**
 * Regression tests for the hardened Auth.js Drizzle adapter.
 *
 * Covers two Sourcery security findings:
 * - No OAuth token persistence: `linkAccount` strips access/refresh/id tokens
 *   before the account row is written.
 * - Hashed session tokens: `createSession` stores a SHA-256 hash, and the
 *   lookup methods hash the presented token.
 *
 * The base `DrizzleAdapter` is mocked so no database is required; we assert
 * that the hardened wrapper calls the base methods with the correct (sanitized)
 * arguments.
 */

const {
  baseCreateSession,
  baseGetSessionAndUser,
  baseUpdateSession,
  baseDeleteSession,
  baseLinkAccount,
} = vi.hoisted(() => ({
  baseCreateSession: vi.fn(),
  baseGetSessionAndUser: vi.fn(),
  baseUpdateSession: vi.fn(),
  baseDeleteSession: vi.fn(),
  baseLinkAccount: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: {} as never,
  schema: {},
}));

vi.mock('@auth/drizzle-adapter', () => ({
  DrizzleAdapter: vi.fn(() => ({
    createUser: vi.fn(),
    getUser: vi.fn(),
    getUserByEmail: vi.fn(),
    getUserByAccount: vi.fn(),
    updateUser: vi.fn(),
    createSession: baseCreateSession,
    getSessionAndUser: baseGetSessionAndUser,
    updateSession: baseUpdateSession,
    deleteSession: baseDeleteSession,
    linkAccount: baseLinkAccount,
    createVerificationToken: vi.fn(),
    useVerificationToken: vi.fn(),
    deleteUser: vi.fn(),
    unlinkAccount: vi.fn(),
    getAccount: vi.fn(),
  })),
}));

import { authAdapter } from './adapter';

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

const RAW_TOKEN = 'raw-session-token-abc123';

describe('authAdapter — OAuth token persistence prevention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('strips access/refresh/id tokens before linking an account', async () => {
    const account = {
      userId: 'user-1',
      type: 'oauth',
      provider: 'github',
      providerAccountId: 'gh-123',
      access_token: 'gho_SECRET_ACCESS',
      refresh_token: 'ghr_SECRET_REFRESH',
      id_token: 'SECRET_ID_TOKEN',
      accessToken: 'gho_SECRET_ACCESS',
      refreshToken: 'ghr_SECRET_REFRESH',
      idToken: 'SECRET_ID_TOKEN',
      expires_at: 1234567890,
    };

    await authAdapter.linkAccount!(account as never);

    expect(baseLinkAccount).toHaveBeenCalledTimes(1);
    const stored = baseLinkAccount.mock.calls[0][0] as Record<string, unknown>;
    // Credentials are stripped under BOTH naming conventions.
    expect(stored).not.toHaveProperty('access_token');
    expect(stored).not.toHaveProperty('refresh_token');
    expect(stored).not.toHaveProperty('id_token');
    expect(stored).not.toHaveProperty('accessToken');
    expect(stored).not.toHaveProperty('refreshToken');
    expect(stored).not.toHaveProperty('idToken');
    // Non-secret identity is preserved.
    expect(stored.provider).toBe('github');
    expect(stored.providerAccountId).toBe('gh-123');
    expect(stored.userId).toBe('user-1');
  });
});

describe('authAdapter — hashed session tokens', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores a SHA-256 hash of the session token, not the raw token', async () => {
    baseCreateSession.mockResolvedValue({ sessionToken: 'stored', userId: 'u' });
    await authAdapter.createSession!({
      sessionToken: RAW_TOKEN,
      userId: 'user-1',
      expires: new Date('2026-01-01T00:00:00Z'),
    });

    expect(baseCreateSession).toHaveBeenCalledTimes(1);
    const stored = baseCreateSession.mock.calls[0][0];
    expect(stored.sessionToken).toBe(sha256(RAW_TOKEN));
    expect(stored.sessionToken).not.toBe(RAW_TOKEN);
    expect(stored.userId).toBe('user-1');
  });

  it('hashes the token when looking up a session', async () => {
    baseGetSessionAndUser.mockResolvedValue({ session: {}, user: {} });
    await authAdapter.getSessionAndUser!(RAW_TOKEN);

    expect(baseGetSessionAndUser).toHaveBeenCalledTimes(1);
    expect(baseGetSessionAndUser.mock.calls[0][0]).toBe(sha256(RAW_TOKEN));
  });

  it('hashes the token when updating a session (SET and WHERE)', async () => {
    baseUpdateSession.mockResolvedValue({ sessionToken: 'stored' });
    await authAdapter.updateSession!({
      sessionToken: RAW_TOKEN,
      expires: new Date('2026-02-01T00:00:00Z'),
    });

    expect(baseUpdateSession).toHaveBeenCalledTimes(1);
    const arg = baseUpdateSession.mock.calls[0][0];
    expect(arg.sessionToken).toBe(sha256(RAW_TOKEN));
  });

  it('hashes the token when deleting a session', async () => {
    baseDeleteSession.mockResolvedValue(undefined);
    await authAdapter.deleteSession!(RAW_TOKEN);

    expect(baseDeleteSession).toHaveBeenCalledTimes(1);
    expect(baseDeleteSession.mock.calls[0][0]).toBe(sha256(RAW_TOKEN));
  });
});
