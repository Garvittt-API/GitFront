'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Revision {
  id: string;
  revisionNumber: number;
  createdAt: string;
}

interface BillingResponse {
  plan: 'free' | 'pro';
  subscriptionStatus: string;
  billingInterval: 'monthly' | 'annual' | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  oneTimeReadmeCredits: number;
}

interface ProfileResponse {
  profile: null | {
    slug: string | null;
    status: 'draft' | 'published';
    document: { identity?: { displayName?: string }; headline?: string } | null;
  };
  revisions: Revision[];
}

export function DashboardWorkspace({ name }: { name: string }) {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [billing, setBilling] = useState<BillingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/billing', { cache: 'no-store' })
      .then(async (response) => response.ok ? await response.json() as BillingResponse : null)
      .then((result) => { if (active && result) setBilling(result); });
    fetch('/api/profile', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load your saved profile.');
        return response.json() as Promise<ProfileResponse>;
      })
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError('Profile storage is unavailable. Check the database connection and try again.');
      });
    return () => {
      active = false;
    };
  }, []);

  const profile = data?.profile;
  const revisions = data?.revisions ?? [];
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-muted-foreground">Welcome, {name}. Your saved workspace is here.</p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{error}</p>}

      {profile?.document ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Current profile</p>
              <h2 className="mt-1 text-xl font-semibold">{profile.document.identity?.displayName ?? profile.slug}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{profile.document.headline || 'No headline added yet.'}</p>
              <p className="mt-2 text-xs text-muted-foreground">Status: {profile.status}</p>
            </div>
            <div className="flex gap-2">
              {profile.status === 'published' && profile.slug && (
                <Link href={`/p/${encodeURIComponent(profile.slug)}`} className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface-muted">
                  View live portfolio
                </Link>
              )}
              <Link href={`/portfolio?username=${encodeURIComponent(profile.slug ?? '')}`} className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
                Edit portfolio
              </Link>
            </div>
          </div>
          <div className="mt-6 border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Revision history</h3>
            {revisions.length ? (
              <ol className="mt-3 flex flex-col gap-2">
                {revisions.map((revision) => (
                  <li key={revision.id} className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
                    <span>Revision {revision.revisionNumber}</span>
                    <time dateTime={revision.createdAt}>{new Date(revision.createdAt).toLocaleString()}</time>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 text-sm text-muted-foreground">No saved revisions yet.</p>}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-semibold">Your workspace is ready</h2>
          <p className="mt-1 text-sm text-muted-foreground">Build and save a README or portfolio draft. Your changes are private until you publish.</p>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <h2 className="font-semibold">Plan: {billing?.plan === 'pro' ? 'Pro' : 'Free'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {billing?.plan === 'pro'
              ? `${billing.billingInterval ?? 'Subscription'} · ${billing.cancelAtPeriodEnd ? 'Cancels at period end' : billing.subscriptionStatus}`
              : `${billing?.oneTimeReadmeCredits ?? 0} one-time README credits`}
          </p>
        </div>
        {billing?.plan === 'pro' ? (
          <form action="/api/billing/portal" method="post">
            <button type="submit" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface-muted">Manage subscription</button>
          </form>
        ) : <Link href="/pricing" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">View plans</Link>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/readme-builder" className="rounded-xl border border-border bg-surface p-6 hover:border-primary">
          <h2 className="font-semibold">README Studio</h2>
          <p className="mt-1 text-sm text-muted-foreground">Build, save, and publish a README from your GitHub profile.</p>
        </Link>
        <Link href="/portfolio" className="rounded-xl border border-border bg-surface p-6 hover:border-primary">
          <h2 className="font-semibold">Portfolio Studio</h2>
          <p className="mt-1 text-sm text-muted-foreground">Turn your work into a hosted public portfolio.</p>
        </Link>
      </div>
    </div>
  );
}
