'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { README_TEMPLATES } from '@/modules/readme/templates';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';
import { CARD_THEMES } from '@/modules/cards/svg';

interface PaletteItem {
  label: string;
  sublabel: string;
  href: string;
  group: 'Studios' | 'README Templates' | 'Portfolio Skins' | 'Card Themes';
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const studios: PaletteItem[] = [
      { label: 'README Studio', sublabel: 'Build & preview GitHub profile READMEs', href: '/readme-builder', group: 'Studios' },
      { label: 'Portfolio Studio', sublabel: 'Hosted portfolios & static .zip export', href: '/portfolio', group: 'Studios' },
      { label: 'Live Card Studio', sublabel: 'Self-hosted SVG stat & language cards', href: '/cards', group: 'Studios' },
      { label: 'Live README Agent', sublabel: 'AI copywriting grounded in GitHub', href: '/readme-agent', group: 'Studios' },
      { label: 'Community Templates', sublabel: 'Shared READMEs ranked by likes', href: '/community-templates', group: 'Studios' },
      { label: 'Marketplace', sublabel: 'Buy & sell portfolio configurations', href: '/marketplace', group: 'Studios' },
      { label: 'Pricing', sublabel: 'Free, Pro, Annual, and $1.99 one-time', href: '/pricing', group: 'Studios' },
    ];
    const readmes: PaletteItem[] = README_TEMPLATES.map((t) => ({
      label: t.name,
      sublabel: `${t.category} · ${t.tier} · ${t.tagline}`,
      href: `/readme-builder?template=${encodeURIComponent(t.id)}`,
      group: 'README Templates',
    }));
    const portfolios: PaletteItem[] = PORTFOLIO_TEMPLATES.map((t) => ({
      label: t.name,
      sublabel: `${t.tier} · ${t.tagline}`,
      href: `/portfolio?template=${encodeURIComponent(t.id)}`,
      group: 'Portfolio Skins',
    }));
    const themes: PaletteItem[] = Object.values(CARD_THEMES).map((t) => ({
      label: `${t.name} Card Theme`,
      sublabel: 'Self-hosted live SVG widget theme',
      href: `/cards?theme=${encodeURIComponent(t.id)}`,
      group: 'Card Themes',
    }));
    return [...studios, ...readmes, ...portfolios, ...themes];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter((item) => `${item.label} ${item.sublabel} ${item.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [allItems, query]);

  function navigate(href: string) {
    setOpen(false);
    setQuery('');
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-9 items-center gap-2 rounded-full border border-border bg-surface-muted px-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground lg:inline-flex"
        aria-label="Search templates and tools"
      >
        <span>Search templates</span>
        <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-24 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center border-b border-border px-4">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search README templates, portfolio skins, card themes…"
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="p-4 text-center text-sm text-muted-foreground">No matching templates or tools.</p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={`${item.group}-${item.label}`}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-muted"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.label}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.sublabel}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {item.group}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
