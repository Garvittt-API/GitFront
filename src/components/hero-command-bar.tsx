'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function HeroCommandBar() {
  const router = useRouter();
  const [username, setUsername] = useState('Garvittt-API');
  const [activeIndex, setActiveIndex] = useState(0);

  const handle = username.trim() || 'Garvittt-API';

  const rows = [
    {
      label: 'Generate README for',
      arg: `@${handle}`,
      shortcut: '⌘↵',
      href: `/readme-builder?username=${encodeURIComponent(handle)}`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M16 13H8" />
          <path d="M16 17H8" />
        </svg>
      ),
    },
    {
      label: 'Preview Portfolio',
      arg: '10 responsive skins',
      shortcut: '⌘B',
      href: `/portfolio?username=${encodeURIComponent(handle)}`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 21V9" />
        </svg>
      ),
    },
    {
      label: 'Design Live SVG Card',
      arg: 'dracula · matrix',
      shortcut: '⌘O',
      href: `/cards?username=${encodeURIComponent(handle)}`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      ),
    },
    {
      label: 'Browse Theme System',
      arg: '8 unified palettes',
      shortcut: '⌘K',
      href: `/themes`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      ),
    },
  ];

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = rows[activeIndex] ?? rows[0]!;
    router.push(target.href);
  }

  return (
    <div className="mx-auto w-full max-w-[640px] overflow-hidden rounded-[14px] border border-white/12 bg-[#0b0d11]/85 text-left shadow-[0_24px_80px_rgba(255,47,58,0.16),0_12px_36px_rgba(0,0,0,0.7)] backdrop-blur-xl">
      {/* Top Search Row */}
      <form onSubmit={onSubmit} className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex flex-1 items-center gap-2.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9c9c9d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <div className="flex flex-1 items-center">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter GitHub username…"
              aria-label="GitHub username"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#9c9c9d]/60"
            />
            <span className="warm-caret ml-0.5 inline-block h-4 w-[2px] shrink-0 bg-[#ff6b4a]" aria-hidden="true" />
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#9c9c9d]">
          Command
        </span>
      </form>

      {/* Four Result Rows */}
      <div className="flex flex-col gap-1 p-2">
        {rows.map((row, idx) => {
          const active = idx === activeIndex;
          return (
            <Link
              key={row.label}
              href={row.href}
              onMouseEnter={() => setActiveIndex(idx)}
              className={
                active
                  ? 'flex items-center justify-between gap-3 rounded-lg border border-[#ff4d4d]/30 bg-gradient-to-r from-[#ff2f3a]/16 via-[#ff6b4a]/10 to-transparent px-3 py-2.5 text-sm text-white transition-colors'
                  : 'flex items-center justify-between gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm text-[#9c9c9d] transition-colors hover:bg-white/[0.04] hover:text-white'
              }
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className={active ? 'text-[#ffb347]' : 'text-[#9c9c9d]'}>{row.icon}</span>
                <span className="truncate font-medium">{row.label}</span>
                <span className="truncate font-mono text-xs text-[#9c9c9d]">{row.arg}</span>
              </span>
              <kbd className="shrink-0 rounded border border-white/12 bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-[#9c9c9d]">
                {row.shortcut}
              </kbd>
            </Link>
          );
        })}
      </div>

      {/* Footer Hints */}
      <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-4 py-2 font-mono text-[11px] text-[#9c9c9d]">
        <span>↑↓ navigate · ↵ open · esc dismiss</span>
        <span className="text-white/70">GitFront</span>
      </div>
    </div>
  );
}
