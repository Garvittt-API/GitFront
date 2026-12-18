/**
 * Auth.js Drizzle adapter — hardened.
 *
 * Wires the `@auth/drizzle-adapter` to our single Drizzle client and the
 * Auth.js-compatible tables in `src/db/schema/auth.ts`. This is the ONE session
 * system for the app — there is no second custom session/token system.
 *
 * Two security hardenings wrap the base adapter (findings from the Sourcery
 * security review):
 *
 * 1. **No OAuth token persistence.** The `accounts` table would otherwise be
 *    capable of storing the GitHub OAuth `access_token` / `refresh_token` /
 *    `id_token` as plaintext. Because GitHub reads use the public API (no
 *    token required after sign-in), these credentials are unnecessary.
 *    `linkAccount` strips them (both the snake_case `TokenEndpointResponse`
 *    field names Auth.js uses and the camelCase table-column keys) before the
 *    row is written, so a database read or backup never yields a usable
 *    GitHub credential.
 *
 * 2. **Hashed session tokens.** The `sessions` table would otherwise store the
 *    raw session token, so a database read or backup enables session replay /
 *    hijacking. `createSession` stores a SHA-256 hash; `getSessionAndUser`,
 *    `updateSession`, and `deleteSession` hash the lookup token. The cookie
 *    still carries the raw token (set by Auth.js); only the at-rest value is a
 *    hash.
 *
 * The base adapter's TypeScript types expect an exact, minimal table shape. Our
 * auth tables are runtime-compatible (the adapter reads columns by key) but
 * carry extra audit columns, so the schema map needs a boundary assertion here.
 * This is a typed interop seam only — the runtime column mapping is correct.
 */
import { createHash } from 'node:crypto';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import type { Adapter, AdapterAccount, AdapterSession } from 'next-auth/adapters';
import { db } from '@/db';
import * as authSchema from '@/db/schema/auth';

/** Hash a session token for at-rest storage (SHA-256 hex). */
function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

const baseAdapter = DrizzleAdapter(db, {
  usersTable: authSchema.users,
  accountsTable: authSchema.accounts,
  sessionsTable: authSchema.sessions,
  verificationTokensTable: authSchema.verificationTokens,
  // The adapter's TS types expect an exact, minimal table shape (snake_case
  // column keys, no extra audit columns). Our tables are runtime-compatible
  // — the adapter reads columns by key — so this is a typed interop seam.
} as never);

/**
 * Credential fields that must never be persisted in the accounts table. Covers
 * both the snake_case `TokenEndpointResponse` names Auth.js uses on the
 * `AdapterAccount` and the camelCase table-column keys, so stripping is robust
 * regardless of which convention the adapter receives.
 */
const SENSITIVE_ACCOUNT_FIELDS = [
  'access_token',
  'refresh_token',
  'id_token',
  'accessToken',
  'refreshToken',
  'idToken',
] as const;

/**
 * The hardened adapter. Spreads the base adapter (so all other methods —
 * `createUser`, `getUser`, `getUserByAccount`, verification tokens, etc. —
 * are unchanged) and overrides the session + account methods that touch
 * sensitive data.
 */
export const authAdapter: Adapter = {
  ...baseAdapter,

  /** Store a hashed session token; never the raw token. */
  async createSession(data: {
    sessionToken: string;
    userId: string;
    expires: Date;
  }): Promise<AdapterSession> {
    return baseAdapter.createSession!({
      ...data,
      sessionToken: hashSessionToken(data.sessionToken),
    });
  },

  /** Look up a session by hashing the presented token. */
  async getSessionAndUser(sessionToken: string) {
    return baseAdapter.getSessionAndUser!(hashSessionToken(sessionToken));
  },

  /** Update a session, hashing the token for both the SET and the WHERE. */
  async updateSession(
    data: Partial<AdapterSession> & Pick<AdapterSession, 'sessionToken'>,
  ) {
    return baseAdapter.updateSession!({
      ...data,
      sessionToken: hashSessionToken(data.sessionToken),
    });
  },

  /** Delete a session by hashing the presented token. */
  async deleteSession(sessionToken: string): Promise<void> {
    await baseAdapter.deleteSession!(hashSessionToken(sessionToken));
  },

  /**
   * Link an account WITHOUT persisting OAuth credentials. Only provider
   * identity (provider + providerAccountId) and non-secret metadata are
   * stored — the access/refresh/id tokens are dropped before the insert.
   */
  async linkAccount(account: AdapterAccount): Promise<void> {
    const stripped: AdapterAccount = { ...account };
    for (const field of SENSITIVE_ACCOUNT_FIELDS) {
      delete (stripped as Record<string, unknown>)[field];
    }
    await baseAdapter.linkAccount!(stripped);
  },
};
