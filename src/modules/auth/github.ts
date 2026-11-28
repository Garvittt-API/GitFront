/**
 * GitHub OAuth provider configuration (Auth.js v5).
 *
 * GitHub **sign-in** only. This provider authenticates a user; it grants NO
 * repository-modification permission. The default GitHub provider requests no
 * repository scope, which is exactly the least-privilege posture we want:
 * signing in must never grant the ability to modify repositories. Repository
 * publishing (deferred) is a separate GitHub App authorization, kept distinct.
 */
import GitHub from 'next-auth/providers/github';
import type { Provider } from 'next-auth/providers';

export function githubProvider(): Provider {
  return GitHub({
    id: 'github',
    name: 'GitHub',
    clientId: process.env.AUTH_GITHUB_ID ?? '',
    clientSecret: process.env.AUTH_GITHUB_SECRET ?? '',
  });
}
