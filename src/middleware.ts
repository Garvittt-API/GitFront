/**
 * Middleware — Auth.js origin enforcement (defense-in-depth).
 *
 * Auth.js v5 (next-auth 5.0.0-beta.32) exposes `trustHost` (required behind a
 * reverse proxy / preview host so the real host arrives in the `Host` header)
 * but does **not** expose a `trustedOrigins` config option. To close the
 * Host-header risk that `trustHost: true` introduces — an attacker who can
 * control the Host header could drive OAuth/sign-in URL generation toward an
 * attacker origin — this middleware enforces origin validation on the Auth.js
 * routes as a defense-in-depth layer.
 *
 * Behavior:
 * - Applies only to `/api/auth/*` (the Auth.js catch-all).
 * - State-changing requests (POST/PUT/PATCH/DELETE) that carry an `Origin`
 *   header are rejected with 403 unless the origin matches an allowed origin
 *   derived from `APP_URL` or `AUTH_TRUSTED_ORIGINS`.
 * - Requests without an `Origin` header (e.g. same-origin navigations) pass
 *   through — Auth.js's own CSRF check still applies.
 * - When no origins are configured (dev/preview with no APP_URL), the check is
 *   a no-op (Auth.js CSRF still applies); configure `APP_URL` /
 *   `AUTH_TRUSTED_ORIGINS` in real deployments to activate enforcement.
 */
import { NextResponse, type NextRequest } from 'next/server';

/** Compute the set of allowed origins from environment configuration. */
function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const add = (raw?: string) => {
    if (!raw) return;
    for (const part of raw.split(',')) {
      const value = part.trim().replace(/\/+$/, '').toLowerCase();
      if (value) origins.add(value);
    }
  };
  add(process.env.APP_URL);
  add(process.env.AUTH_TRUSTED_ORIGINS);
  return origins;
}

export function middleware(request: NextRequest) {
  // Only guard the Auth.js routes.
  if (!request.nextUrl.pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  // Safe methods carry no CSRF/origin risk.
  const method = request.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return NextResponse.next();
  }

  const origin = request.headers.get('origin');
  if (!origin) {
    // No origin header — Auth.js's own CSRF check handles this.
    return NextResponse.next();
  }

  const allowed = getAllowedOrigins();
  if (allowed.size === 0) {
    // No origins configured — cannot validate. Auth.js CSRF still applies.
    return NextResponse.next();
  }

  const normalized = origin.replace(/\/+$/, '').toLowerCase();
  if (!allowed.has(normalized)) {
    return NextResponse.json(
      { error: 'Untrusted origin' },
      { status: 403 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/auth/:path*',
};
