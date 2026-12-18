'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { README_TEMPLATES } from '@/modules/readme/templates';

interface CommunityTemplate {
  id: string;
  title: string;
  slug: string;
  description: string;
  markdown: string;
  authorName: string | null;
  likes: number;
  liked: boolean;
  useCount: number;
}

export default function CommunityTemplatesPage() {
  const router = useRouter();
  const [items, setItems] = useState<CommunityTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [readme, setReadme] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/community-templates', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Gallery unavailable.');
        return result.templates as CommunityTemplate[];
      })
      .then((templates) => {
        if (active) setItems(templates);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Gallery unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function like(item: CommunityTemplate) {
    setError(null);
    try {
      const response = await fetch(`/api/community-templates/${encodeURIComponent(item.id)}/like`, {
        method: item.liked ? 'DELETE' : 'PUT',
      });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? 'Could not update your like.');
      setItems((current) => current.map((entry) => entry.id === item.id
        ? { ...entry, likes: result.likes, liked: result.liked }
        : entry));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your like.');
    }
  }

  async function handleUseTemplate(item: CommunityTemplate) {
    setError(null);
    try {
      const response = await fetch(`/api/community-templates/${encodeURIComponent(item.id)}/use`, { method: 'POST' });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? 'Could not use this template.');
      await navigator.clipboard.writeText(result.markdown as string);
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, useCount: entry.useCount + 1 } : entry));
      setNotice(`Copied “${result.title}” Markdown. Paste it into your README and customize it.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not use this template.');
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const response = await fetch('/api/community-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, markdown: readme }),
      });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) throw new Error(result.error ?? 'Could not submit template.');
      setNotice(result.message ?? 'Submitted for review.');
      setTitle('');
      setDescription('');
      setReadme('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit template.');
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Community templates</h1>
        <p className="mt-2 text-muted-foreground">
          Share your README template with the community. Submissions enter review before becoming public; likes and creator attribution are account-backed.
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm">{notice}</p>}

      <section>
        <h2 className="text-xl font-semibold">Community gallery</h2>
        {loading ? <p className="mt-4 text-sm text-muted-foreground">Loading templates…</p> : items.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface p-5 text-sm text-muted-foreground">
            No community templates have been approved yet. Be the first to submit one.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...items].sort((a, b) => b.likes - a.likes).map((item) => (
              <article key={item.id} className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{item.title}</h3>
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">Community</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{item.description || 'README template'}</p>
                <p className="mt-2 text-xs text-muted-foreground">by {item.authorName || 'GitFront creator'}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => like(item)}
                    className={`rounded-md border px-3 py-1.5 text-sm font-medium ${item.liked ? 'border-primary text-primary' : 'border-border hover:bg-surface-muted'}`}
                  >
                    ♥ {item.likes} {item.liked ? 'Liked' : 'Like'}
                  </button>
                  <span className="text-xs text-muted-foreground">{item.useCount} uses</span>
                </div>
                <button onClick={() => handleUseTemplate(item)} className="mt-3 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-surface-muted">Use template · Copy Markdown</button>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-primary">Preview Markdown</summary>
                  <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{item.markdown}</pre>
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-semibold">Submit a README template</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sign in with GitHub to submit; your work is queued for review before it appears publicly.</p>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Template title" maxLength={120} required className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary" />
          <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Short description (optional)" maxLength={500} className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary" />
          <textarea value={readme} onChange={(event) => setReadme(event.target.value)} placeholder="# README template Markdown…" rows={8} maxLength={20_000} minLength={20} required className="rounded-md border border-border bg-background px-3 py-2 font-mono text-sm outline-none focus:border-primary" />
          <button type="submit" className="h-10 w-fit rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90">Submit for review</button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Built-in README templates</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {README_TEMPLATES.slice(0, 9).map((template) => (
            <div key={template.id} className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{template.name}</span>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium">{template.tier === 'free' ? 'Free' : 'Pro'}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{template.tagline}</p>
              <p className="mt-2 text-xs text-muted-foreground">{template.saves} saves</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
