/**
 * Auth.js (next-auth v5) configuration — the single authentication/session
 * system for GitFront.
 *
 * - GitHub OAuth (sign-in only; no repo permissions).
 * - Database session strategy via the Drizzle adapter.
 * - One session system — no second custom auth.
 *
 * Exports `handlers`, `auth`, `signIn`, `signOut` for use across the app.
 *
 * --- trustHost / Host-header hardening (Sourcery review) ---
 * `trustHost: true` is required when Auth.js runs behind a reverse proxy or
 * preview host: the real host arrives in the `Host` / `x-forwarded-host`
 * header, and Auth.js uses it to build absolute URLs (OAuth callbacks, etc.).
 * Without it, Auth.js cannot build correct URLs behind a proxy.
 *
 * The security risk: an attacker who can control the Host header (via a
 * misconfigured proxy or direct access) could drive Auth.js URL generation
 * toward an attacker-controlled origin.
 *
 * Hardening (defense-in-depth): this version of Auth.js (5.0.0-beta.32) does
 * not expose a `trustedOrigins` config option, so origin enforcement is done
 * in `src/middleware.ts`, which rejects state-changing requests to
 * `/api/auth/*` whose `Origin` header is not in the allowed set derived from
 * `APP_URL` / `AUTH_TRUSTED_ORIGINS`. Auth.js's built-in CSRF check also
 * applies. Configure `APP_URL` (and/or `AUTH_TRUSTED_ORIGINS`) to the real
 * app origin(s) in production to activate enforcement.
 */
import NextAuth from 'next-auth';
import { authAdapter } from '@/modules/auth/adapter';
import { githubProvider } from '@/modules/auth/github';

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Trust the incoming host header — required behind proxies / preview hosts.
  // Origin enforcement for state-changing auth requests is provided by
  // `src/middleware.ts` (defense-in-depth); see the module doc above.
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
