/**
 * Auth.js (next-auth v5) configuration — the single authentication/session
 * system for GitFront.
 *
 * - GitHub OAuth (sign-in only; no repo permissions).
 * - Database session strategy via the Drizzle adapter.
 * - One session system — no second custom auth.
 *
 * Exports `handlers`, `auth`, `signIn`, `signOut` for use across the app.
 */
import NextAuth from 'next-auth';
import { authAdapter } from '@/modules/auth/adapter';
import { githubProvider } from '@/modules/auth/github';

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Trust the incoming host header (required behind proxies / preview hosts).
  trustHost: true,

  // Persistent, revocable sessions stored in PostgreSQL.
  session: { strategy: 'database' },

  // The one and only session store.
  adapter: authAdapter,

  providers: [githubProvider()],

  // Attach the internal user id to the session for downstream authorization.
  callbacks: {
    session({ session, user }) {
      if (user?.id) {
        session.user.id = user.id;
      }
      return session;
    },
  },
});

// Session/User types are owned by Auth.js (v5) — the single source of truth
// for the session shape. Re-exported for use across the app.
import type { Session, User } from 'next-auth';
export type { Session, User };
