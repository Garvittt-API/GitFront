'use client';

import { useEffect, useState } from 'react';

interface Submission {
  id: string;
  title: string;
  description: string;
  markdown: string;
  author: string | null;
  createdAt: string;
}

export default function CommunityModerationPage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [message, setMessage] = useState('Loading moderation queue…');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/community-templates', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Queue unavailable.');
        if (active) {
          setItems(result.submissions as Submission[]);
          setMessage(result.submissions.length ? '' : 'No submissions are waiting for review.');
        }
      })
      .catch((error: unknown) => {
        if (active) setMessage(error instanceof Error ? error.message : 'Queue unavailable.');
      });
    return () => { active = false; };
  }, []);

  async function review(id: string, status: 'published' | 'rejected') {
    setMessage('Saving review…');
    try {
      const response = await fetch(`/api/admin/community-templates?id=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Review failed.');
      setItems((current) => current.filter((item) => item.id !== id));
      setMessage(status === 'published' ? 'Template approved and published.' : 'Template rejected.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Review failed.');
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Community moderation</h1>
        <p className="mt-2 text-muted-foreground">Only configured administrator GitHub accounts can review submissions.</p>
      </div>
      {message && <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm">{message}</p>}
      {items.map((item) => (
        <article key={item.id} className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">{item.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{item.description} · by {item.author ?? 'unknown'}</p>
          <pre className="mt-4 max-h-80 overflow-auto rounded-md bg-surface-muted p-4 text-xs">{item.markdown}</pre>
          <div className="mt-4 flex gap-2">
            <button onClick={() => review(item.id, 'published')} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Approve</button>
            <button onClick={() => review(item.id, 'rejected')} className="rounded-md border border-border px-4 py-2 text-sm">Reject</button>
          </div>
        </article>
      ))}
    </div>
  );
}
