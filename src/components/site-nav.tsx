'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, GitBranch, Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { CommandPalette } from '@/components/command-palette';
import { cn } from '@/lib/cn';

type MenuId = 'templates' | 'portfolio' | 'community' | 'tools' | null;

export function SiteNav() {
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    function onPointerDown(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const toggle = (id: Exclude<MenuId, null>) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <nav
        ref={navRef}
        className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5"
        aria-label="Primary"
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="flex items-center gap-6">
          <Link
            href="/"
            onClick={() => setOpenMenu(null)}
            className="flex shrink-0 items-center gap-2 font-display text-lg font-bold text-ink"
          >
            <span className="grid h-7 w-7 place-items-center rounded-md bg-[#12171D] text-[#2DA44E]">
              <GitBranch size={16} />
            </span>
            GitFront
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <div className="relative" onMouseEnter={() => setOpenMenu('tools')}>
              <button
                type="button"
                onClick={() => toggle('tools')}
                aria-expanded={openMenu === 'tools'}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                  openMenu === 'tools' ? 'bg-surface text-ink' : 'text-ink/75 hover:text-ink',
                )}
              >
                Studio <ChevronDown size={14} className={cn('transition-transform', openMenu === 'tools' && 'rotate-180')} />
              </button>
              {openMenu === 'tools' && (
                <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface p-2 shadow-lg">
                  <Link href="/app/skins" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">10-Tool Suite</p>
                    <p className="text-xs text-ink/60">Skins, Avatar, Wrapped, Insights & Visualizer</p>
                  </Link>
                  <Link href="/readme-builder" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">README Studio</p>
                    <p className="text-xs text-ink/60">20 templates with live Markdown preview</p>
                  </Link>
                  <Link href="/cards" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Live Card Studio</p>
                    <p className="text-xs text-ink/60">Self-hosted SVG stat & language cards</p>
                  </Link>
                  <Link href="/themes" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Theme Catalog</p>
                    <p className="text-xs text-ink/60">8 unified color systems</p>
                  </Link>
                </div>
              )}
            </div>

            <div className="relative" onMouseEnter={() => setOpenMenu('portfolio')}>
              <button
                type="button"
                onClick={() => toggle('portfolio')}
                aria-expanded={openMenu === 'portfolio'}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                  openMenu === 'portfolio' ? 'bg-surface text-ink' : 'text-ink/75 hover:text-ink',
                )}
              >
                Portfolio <ChevronDown size={14} className={cn('transition-transform', openMenu === 'portfolio' && 'rotate-180')} />
              </button>
              {openMenu === 'portfolio' && (
                <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface p-2 shadow-lg">
                  <Link href="/portfolio" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Portfolio Studio</p>
                    <p className="text-xs text-ink/60">10 skins + static .zip download</p>
                  </Link>
                  <Link href="/app/cases" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Case Studies</p>
                    <p className="text-xs text-ink/60">Problem, build & result per repo</p>
                  </Link>
                </div>
              )}
            </div>

            <div className="relative" onMouseEnter={() => setOpenMenu('community')}>
              <button
                type="button"
                onClick={() => toggle('community')}
                aria-expanded={openMenu === 'community'}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                  openMenu === 'community' ? 'bg-surface text-ink' : 'text-ink/75 hover:text-ink',
                )}
              >
                Community <ChevronDown size={14} className={cn('transition-transform', openMenu === 'community' && 'rotate-180')} />
              </button>
              {openMenu === 'community' && (
                <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface p-2 shadow-lg">
                  <Link href="/community-templates" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Community Templates</p>
                    <p className="text-xs text-ink/60">Earn 1 month Pro at 20 uses</p>
                  </Link>
                  <Link href="/marketplace" onClick={() => setOpenMenu(null)} className="block rounded-lg p-2.5 hover:bg-canvas">
                    <p className="text-sm font-semibold">Marketplace</p>
                    <p className="text-xs text-ink/60">Buy and sell portfolio systems</p>
                  </Link>
                </div>
              )}
            </div>

            <Link href="/pricing" className="rounded-md px-2.5 py-1.5 text-sm font-medium text-ink/75 hover:text-ink">
              Pricing
            </Link>
            <Link href="/dashboard" className="rounded-md px-2.5 py-1.5 text-sm font-medium text-ink/75 hover:text-ink">
              Dashboard
            </Link>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <CommandPalette />
          <ThemeToggle />
          <Link href="/auth/signin" className="btn-s hidden md:inline-flex">
            Log in
          </Link>
          <Link href="/app/skins" className="btn-p hidden sm:inline-flex">
            Start free
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <Link href="/app/skins" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">10-Tool Suite</Link>
            <Link href="/readme-builder" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">README Studio</Link>
            <Link href="/portfolio" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Portfolio Studio</Link>
            <Link href="/cards" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Cards</Link>
            <Link href="/themes" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Themes</Link>
            <Link href="/community-templates" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Community</Link>
            <Link href="/marketplace" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Marketplace</Link>
            <Link href="/pricing" onClick={() => setMobileOpen(false)} className="rounded-md px-3 py-2 hover:bg-canvas">Pricing</Link>
            <Link href="/auth/signin" onClick={() => setMobileOpen(false)} className="btn-p mt-2 w-full">Log in</Link>
          </div>
        </div>
      )}
    </header>
  );
}
