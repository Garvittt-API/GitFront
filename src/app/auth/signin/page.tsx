'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function SignInForm() {
  const params = useSearchParams();
  const callbackUrl = params.get('callbackUrl') ?? '/dashboard';

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 pt-16 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Sign in to GitFront</h1>
      <p className="text-muted-foreground">
        Sign in with GitHub to save drafts, export, and publish. Previewing is always free
        without an account.
      </p>
      <button
        onClick={() => signIn('github', { callbackUrl })}
        className="h-12 w-full rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Continue with GitHub
      </button>
      <p className="text-xs text-muted-foreground">
        Signing in does not grant GitFront permission to modify your repositories.
        Publishing to GitHub is a separate, explicit step.
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
