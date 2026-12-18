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
  if (configured.includes(normalized)) return true;

  // Next runs behind a reverse proxy in production and preview environments.
  // Trust the forwarded host/protocol injected by that proxy when present.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    ?? new URL(request.url).protocol.replace(':', '');
  return Boolean(host && `${protocol}://${host}`.toLowerCase() === normalized);
}
