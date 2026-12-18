'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';

interface Purchase {
  id: string;
  title: string;
  templateConfig: { templateId: string };
  paidAt: string | null;
}

interface Listing {
  id: string;
  title: string;
  slug: string;
  description: string;
  templateConfig: { templateId: string };
  priceCents: number;
  currency: string;
  salesCount: number;
  author: string | null;
}

export default function MarketplacePage() {
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState(PORTFOLIO_TEMPLATES[0]?.id ?? 'classic');
  const [price, setPrice] = useState('0');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/marketplace')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Marketplace unavailable.');
        return result.listings as Listing[];
      })
      .then((data) => { if (active) setListings(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Marketplace unavailable.'); });
    fetch('/api/marketplace/purchases', { cache: 'no-store' })
      .then(async (response) => response.ok ? await response.json() as { purchases: Purchase[] } : null)
      .then((result) => { if (active && result) setPurchases(result.purchases); });
    return () => { active = false; };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const response = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, templateId, priceCents: Math.round(Number(price) * 100) }),
      });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? 'Could not submit listing.');
      setMessage(result.message ?? 'Listing submitted for review.');
      setTitle('');
      setDescription('');
      setPrice('0');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit listing.');
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Developer portfolio marketplace</h1>
        <p className="mt-2 text-muted-foreground">Browse reviewed portfolio system listings or submit a free configuration based on a built-in renderer.</p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{error}</p>}
      {message && <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm">{message}</p>}

      {purchases.length > 0 && (
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">Your purchases</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {purchases.map((purchase) => (
              <li key={purchase.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{purchase.title}</span>
                <Link href={`/portfolio?template=${encodeURIComponent(purchase.templateConfig.templateId)}`} className="text-primary underline">Use this system</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-xl font-semibold">Community marketplace</h2>
        {listings.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface p-5 text-sm text-muted-foreground">No listings have been approved yet. Submit a free listing to get started.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => {
              const template = PORTFOLIO_TEMPLATES.find((item) => item.id === listing.templateConfig.templateId);
              return (
                <article key={listing.id} className="rounded-xl border border-border bg-surface p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{listing.title}</h3>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">{listing.priceCents === 0 ? 'Free' : `${(listing.priceCents / 100).toFixed(2)} ${listing.currency}`}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{listing.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">by {listing.author ?? 'GitFront creator'}{template ? ` · ${template.name}` : ''} · {listing.salesCount} sales</p>
                  {listing.priceCents > 0 ? (
                    <a href={`/api/checkout?listing=${encodeURIComponent(listing.id)}`} className="mt-4 inline-block text-sm font-medium text-primary underline">Buy this system · ${(listing.priceCents / 100).toFixed(2)} {listing.currency}</a>
                  ) : (
                    <Link href={`/portfolio?template=${encodeURIComponent(listing.templateConfig.templateId)}`} className="mt-4 inline-block text-sm font-medium text-primary underline">Preview this system</Link>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-semibold">Submit a portfolio system</h2>
        <p className="mt-1 text-sm text-muted-foreground">Listings are stored in the database and reviewed before publishing. Paid listings require completed Stripe seller onboarding; transactions are split to the seller with the platform fee shown in the listing terms.</p>
        <form action="/api/stripe/connect" method="post" className="mt-3">
          <button type="submit" className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface-muted">Connect or manage seller payouts</button>
        </form>
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Listing title" maxLength={120} required className="h-10 rounded-md border border-border bg-background px-3 text-sm" />
          <select value={templateId} onChange={(event) => setTemplateId(event.target.value)} className="h-10 rounded-md border border-border bg-background px-3 text-sm">
            {PORTFOLIO_TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Price (USD)
            <input type="number" min="0" max="999" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="h-10 w-28 rounded-md border border-border bg-background px-3 text-foreground" />
          </label>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe your layout and intended audience (20–1000 characters)" minLength={20} maxLength={1000} required rows={3} className="rounded-md border border-border bg-background px-3 py-2 text-sm sm:col-span-2" />
          <button type="submit" className="h-10 w-fit rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">Submit free listing</button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Built-in systems</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_TEMPLATES.map((template) => (
            <Link key={template.id} href={`/portfolio?template=${encodeURIComponent(template.id)}`} className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
              <div className="flex items-center justify-between gap-2"><span className="font-semibold">{template.name}</span><span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">{template.tier === 'free' ? 'Free' : 'Pro'}</span></div>
              <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
