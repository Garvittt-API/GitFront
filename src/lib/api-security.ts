/** Same-origin guard for cookie-authenticated state-changing endpoints. */
export function isTrustedMutationOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const normalized = parsed.origin.toLowerCase();

  const configured = [process.env.APP_URL, process.env.AUTH_TRUSTED_ORIGINS]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value.split(','))
    .map((value) => {
      try {
        return new URL(value.trim()).origin.toLowerCase();
      } catch {
        return '';
      }
    })
    .filter(Boolean);
  if (configured.length > 0) {
    return configured.includes(normalized);
  }

  // Fallback for local dev when APP_URL / AUTH_TRUSTED_ORIGINS are unset.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    ?? new URL(request.url).protocol.replace(':', '');
  return Boolean(host && `${protocol}://${host}`.toLowerCase() === normalized);
}

/**
 * Restrict post-auth redirects to internal relative paths to prevent open redirects.
 */
export function sanitizeCallbackUrl(raw: string | null | undefined, fallback = '/dashboard'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
