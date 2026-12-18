'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CARD_THEMES, type CardThemeId } from '@/modules/cards/svg';
import { cn } from '@/lib/cn';

const THEME_META: Record<CardThemeId, { mood: string; category: 'Developer' | 'Cyber' | 'Minimal' | 'Nature' }> = {
  dracula: { mood: 'Classic dark developer aesthetic', category: 'Developer' },
  matrix: { mood: 'Terminal code-rain neon green', category: 'Cyber' },
  ocean: { mood: 'Deep sea cool blue gradients', category: 'Nature' },
  cyberpunk: { mood: 'High-contrast synthwave HUD', category: 'Cyber' },
  zen: { mood: 'Warm minimalist stone paper', category: 'Minimal' },
  nord: { mood: 'Arctic frost slate & cyan', category: 'Developer' },
  'tokyo-night': { mood: 'Midnight Tokyo indigo & violet', category: 'Developer' },
  default: { mood: 'Crisp light studio card', category: 'Minimal' },
};

export default function ThemesCatalogPage() {
  const [username, setUsername] = useState('Garvittt-API');
  const [activeUser, setActiveUser] = useState('Garvittt-API');
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  const themes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(CARD_THEMES).filter((t) => {
      const meta = THEME_META[t.id];
      if (category !== 'All' && meta.category !== category) return false;
      if (q && !`${t.name} ${meta.mood} ${meta.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, search]);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Unified visual theme system · 8 themes
          </span>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">One theme for your entire GitHub profile.</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Preview every GitFront theme live with your real GitHub stats before embedding it in your README or portfolio.
          </p>
        </div>
        <Link
          href={`/cards?username=${encodeURIComponent(activeUser)}`}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          Open Card Studio →
        </Link>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (username.trim()) setActiveUser(username.trim());
          }}
          className="flex flex-1 items-center gap-2"
        >
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="GitHub username (e.g. Garvittt-API)"
            aria-label="GitHub username"
            className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-95"
          >
            Preview
          </button>
        </form>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search themes…"
          aria-label="Search themes"
          className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary sm:w-56"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Developer', 'Cyber', 'Minimal', 'Nature'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
              category === cat
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface hover:bg-surface-muted',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((t) => {
          const meta = THEME_META[t.id];
          return (
            <div
              key={t.id}
              className="group relative overflow-hidden rounded-[26px] border border-border bg-surface p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
              style={{
                backgroundImage: `radial-gradient(circle at 95% 5%, ${t.accent}22, transparent 55%)`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {meta.category}
                  </span>
                  <h2 className="mt-2 text-lg font-bold">{t.name}</h2>
                  <p className="text-xs text-muted-foreground">{meta.mood}</p>
                </div>
                <span
                  className="h-9 w-9 shrink-0 rounded-xl border border-border"
                  style={{
                    backgroundColor: t.bg,
                    boxShadow: `0 6px 18px ${t.accent}55, inset 0 0 0 3px ${t.accent}`,
                  }}
                  aria-hidden="true"
                />
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/card/${encodeURIComponent(activeUser)}?type=stats&theme=${t.id}`}
                  alt={`${t.name} theme preview for ${activeUser}`}
                  className="w-full"
                  loading="lazy"
                />
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-mono text-muted-foreground">?theme={t.id}</span>
                <Link
                  href={`/cards?username=${encodeURIComponent(activeUser)}&theme=${t.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  Customize & embed →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
