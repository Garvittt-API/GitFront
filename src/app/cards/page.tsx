'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CARD_THEMES, type CardThemeId, type CardType } from '@/modules/cards/svg';
import { cn } from '@/lib/cn';

const CARD_TYPES: Array<{ id: CardType; label: string; description: string }> = [
  { id: 'stats', label: 'GitHub Stats', description: 'Repos, stars, forks, followers & rank badge' },
  { id: 'languages', label: 'Top Languages', description: 'Horizontal language share breakdown' },
  { id: 'devcard', label: 'Developer Card', description: 'Identity card with bio, top stack & stats' },
  { id: 'game', label: 'Activity Matrix', description: 'Contribution & activity grid widget' },
];

function CardsStudioInner() {
  const params = useSearchParams();
  const initialTheme = params.get('theme');
  const [username, setUsername] = useState(params.get('username') ?? 'torvalds');
  const [activeUser, setActiveUser] = useState(params.get('username') ?? 'torvalds');
  const [cardType, setCardType] = useState<CardType>('stats');
  const [theme, setTheme] = useState<CardThemeId>(
    initialTheme && Object.hasOwn(CARD_THEMES, initialTheme) ? (initialTheme as CardThemeId) : 'dracula',
  );
  const [copiedMode, setCopiedMode] = useState<'md' | 'html' | null>(null);

  const safeUser = activeUser.trim() || 'torvalds';
  const cardPath = `/api/card/${encodeURIComponent(safeUser)}?type=${cardType}&theme=${theme}`;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const markdownSnippet = `![GitFront ${cardType}](${origin}${cardPath})`;
  const htmlSnippet = `<img src="${origin}${cardPath}" alt="${safeUser} GitFront ${cardType}" />`;

  async function copySnippet(mode: 'md' | 'html') {
    const text = mode === 'md' ? markdownSnippet : htmlSnippet;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2000);
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Self-hosted SVG widgets · 8 themes
          </span>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">Design the card people notice first.</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Generate live, self-hosted SVG stat cards, language bars, developer cards, and activity matrices that refresh automatically in any GitHub README.
          </p>
        </div>
        <Link
          href={`/readme-builder?username=${encodeURIComponent(safeUser)}`}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          Open in README Studio →
        </Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (username.trim()) setActiveUser(username.trim());
        }}
        className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3 sm:flex-row"
      >
        <div className="flex flex-1 items-center gap-2 rounded-xl bg-surface-muted px-4">
          <span className="font-mono text-sm text-muted-foreground">@</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="GitHub username"
            aria-label="GitHub username"
            className="h-11 w-full bg-transparent text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-95"
        >
          Update live card
        </button>
      </form>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">1. Card type</h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {CARD_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCardType(item.id)}
                  className={cn(
                    'rounded-2xl border p-4 text-left transition-colors',
                    cardType === item.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface hover:border-primary/40',
                  )}
                >
                  <p className="font-semibold">{item.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">2. Visual theme</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {Object.values(CARD_THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors',
                    theme === t.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface hover:border-primary/40',
                  )}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: t.bg, boxShadow: `inset 0 0 0 3px ${t.accent}` }}
                  />
                  <span className="truncate">{t.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-7">
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-border bg-surface-muted p-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cardPath}
              alt={`${safeUser} ${cardType} card`}
              className="max-w-full rounded-xl shadow-lg"
            />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="font-semibold">Embed in your GitHub README</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Copy the Markdown or HTML snippet below and paste it into your profile <code>README.md</code>.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted px-3 py-2">
                <code className="truncate text-xs">{markdownSnippet}</code>
                <button
                  type="button"
                  onClick={() => copySnippet('md')}
                  className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:opacity-90"
                >
                  {copiedMode === 'md' ? 'Copied!' : 'Copy Markdown'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted px-3 py-2">
                <code className="truncate text-xs">{htmlSnippet}</code>
                <button
                  type="button"
                  onClick={() => copySnippet('html')}
                  className="shrink-0 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted"
                >
                  {copiedMode === 'html' ? 'Copied!' : 'Copy HTML'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CardsPage() {
  return (
    <Suspense>
      <CardsStudioInner />
    </Suspense>
  );
}
