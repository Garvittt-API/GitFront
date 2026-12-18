'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { seeded, type SkinTheme } from '@/modules/studio/skins';

export function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="btn-s"
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => {});
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? <Check size={15} /> : <Copy size={15} />}
      {ok ? 'Copied' : label}
    </button>
  );
}

export function ContributionGrid({ seed, t, cols = 14 }: { seed: string; t: SkinTheme; cols?: number }) {
  return (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {seeded(seed, cols * 7).map((v, i) => (
        <i key={i} className="aspect-square rounded-[2px]" style={{ background: t.cells[v] }} />
      ))}
    </div>
  );
}

export function SkinCard({
  login,
  name,
  avatar,
  stars,
  followers,
  reposCount,
  t,
}: {
  login: string;
  name: string;
  avatar?: string;
  stars: number;
  followers: number;
  reposCount: number;
  t: SkinTheme;
}) {
  return (
    <div className="rounded-xl border border-line/40 p-5 shadow-xs" style={{ background: t.bg, color: t.fg }}>
      <div className="mb-4 flex items-center gap-3">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt={login} className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <span className="h-12 w-12 rounded-full" style={{ background: t.accent }} />
        )}
        <div>
          <div className="font-display text-lg font-bold leading-tight">{name}</div>
          <div className="text-sm opacity-70">@{login}</div>
        </div>
      </div>
      <ContributionGrid seed={login} t={t} />
      <div className="mt-4 flex gap-5 text-sm">
        <span><b style={{ color: t.accent }}>{stars}</b> stars</span>
        <span><b style={{ color: t.accent }}>{followers}</b> followers</span>
        <span><b style={{ color: t.accent }}>{reposCount}</b> repos</span>
      </div>
    </div>
  );
}
