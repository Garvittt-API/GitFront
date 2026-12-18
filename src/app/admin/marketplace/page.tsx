'use client';

import { useEffect, useState } from 'react';

interface Listing {
  id: string;
  title: string;
  description: string;
  status: string;
  author: string | null;
  templateConfig: { templateId: string };
}

export default function MarketplaceModerationPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [message, setMessage] = useState('Loading review queue…');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/marketplace', { cache: 'no-store' }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Queue unavailable.');
      if (active) {
        setItems(result.listings as Listing[]);
        setMessage(result.listings.length ? '' : 'No listings are awaiting review.');
      }
    }).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'Queue unavailable.');
    });
    return () => { active = false; };
  }, []);

  async function review(id: string, status: 'published' | 'archived') {
    try {
      const response = await fetch(`/api/admin/marketplace?id=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Review failed.');
      setItems((current) => current.filter((item) => item.id !== id));
      setMessage(status === 'published' ? 'Listing approved.' : 'Listing archived.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Review failed.');
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Marketplace review queue</h1>
      {message && <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm">{message}</p>}
      {items.map((item) => (
        <article key={item.id} className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">{item.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{item.description} · by {item.author ?? 'unknown'} · {item.templateConfig.templateId}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => review(item.id, 'published')} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Approve</button>
            <button onClick={() => review(item.id, 'archived')} className="rounded-md border border-border px-4 py-2 text-sm">Archive</button>
          </div>
        </article>
      ))}
    </div>
  );
}
