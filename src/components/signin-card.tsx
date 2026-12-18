'use client';

import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { GitBranch, ShieldCheck } from 'lucide-react';
import { sanitizeCallbackUrl } from '@/lib/api-security';

export function SignInCard({ oauthConfigured }: { oauthConfigured: boolean }) {
  const params = useSearchParams();
  const callbackUrl = sanitizeCallbackUrl(params.get('callbackUrl'), '/dashboard');

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 pt-12">
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#12171D] text-[#2DA44E]">
          <GitBranch size={22} />
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">Sign in to GitFront</h1>
        <p className="mt-2 text-sm text-ink/70">
          Sign in with GitHub to save drafts, export READMEs, and publish your portfolio.
        </p>

        {oauthConfigured ? (
          <button
            type="button"
            onClick={() => signIn('github', { callbackUrl })}
            className="btn-p mt-6 h-11 w-full"
          >
            Continue with GitHub
          </button>
        ) : (
          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-left text-xs leading-relaxed">
            <p className="font-semibold text-ink">GitHub OAuth is not configured yet</p>
            <p className="mt-1 text-ink/75">
              Set real <code>AUTH_GITHUB_ID</code> and <code>AUTH_GITHUB_SECRET</code> values in{' '}
              <code>.env.local</code> from{' '}
              <a
                href="https://github.com/settings/developers"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-gh underline"
              >
                GitHub Developer Settings ↗
              </a>{' '}
              (callback: <code>http://localhost:3000/api/auth/callback/github</code>), then restart the server.
            </p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-ink/60">
          <ShieldCheck size={14} className="text-gh" />
          <span>Sign-in only — requests zero repository write access.</span>
        </div>
      </div>

      <p className="text-center text-sm text-ink/70">
        Just want to try it?{' '}
        <Link href="/app/skins" className="font-medium text-ink underline">
          Preview all 10 tools without signing in →
        </Link>
      </p>
    </div>
  );
}
