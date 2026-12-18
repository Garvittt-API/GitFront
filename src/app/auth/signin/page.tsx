import { Suspense } from 'react';
import { SignInCard } from '@/components/signin-card';

export const dynamic = 'force-dynamic';

export default function SignInPage() {
  const id = process.env.AUTH_GITHUB_ID ?? '';
  const secret = process.env.AUTH_GITHUB_SECRET ?? '';
  const oauthConfigured = Boolean(
    id && secret && !id.startsWith('REPLACE_WITH_') && !secret.startsWith('REPLACE_WITH_'),
  );

  return (
    <Suspense>
      <SignInCard oauthConfigured={oauthConfigured} />
    </Suspense>
  );
}
