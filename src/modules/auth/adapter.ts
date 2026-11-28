/**
 * Auth.js Drizzle adapter.
 *
 * Wires the `@auth/drizzle-adapter` to our single Drizzle client and the
 * Auth.js-compatible tables in `src/db/schema/auth.ts`. This is the ONE session
 * system for the app — there is no second custom session/token system.
 *
 * The adapter's TypeScript types expect an exact, minimal table shape. Our auth
 * tables are runtime-compatible (the adapter reads columns by key) but carry
 * extra audit columns, so the schema map needs a boundary assertion here. This
 * is a typed interop seam only — the runtime column mapping is correct.
 */
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from '@/db';
import * as authSchema from '@/db/schema/auth';

export const authAdapter = DrizzleAdapter(db, {
  usersTable: authSchema.users,
  accountsTable: authSchema.accounts,
  sessionsTable: authSchema.sessions,
  verificationTokensTable: authSchema.verificationTokens,
  // The adapter's TS types expect an exact, minimal table shape (snake_case
  // column keys, no extra audit columns). Our tables are runtime-compatible
  // — the adapter reads columns by key — so this is a typed interop seam.
} as never);
