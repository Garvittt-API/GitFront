'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Search } from 'lucide-react';
import type { GitHubProfileData } from '@/modules/github/types';
import {
  buildSimpleReadmeMd,
  cardMd,
  SKIN_THEMES,
  skinMd,
  type SkinTheme,
} from '@/modules/studio/skins';
import { ContributionGrid, CopyBtn, SkinCard } from '@/components/skin-card';

const TOOLS = [
  ['skins', 'Profile skins'],
  ['readme', 'README generator'],
  ['avatar', 'Avatar'],
  ['cards', 'Cards'],
  ['wrapped', 'GitHub Wrapped'],
  ['portfolio', 'Portfolio'],
  ['cases', 'Case studies'],
  ['insights', 'Insights'],
  ['visualizer', 'Repo visualizer'],
  ['settings', 'Settings'],
] as const;

function dl(name: string, body: string, type: string) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([body], { type }));
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function buildAvatarSvg(login: string, t: SkinTheme): string {
  const cells = Array.from({ length: 25 }, (_, i) => (login.charCodeAt(i % login.length) * (i + 3)) % 5);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="${t.bg}"/>${cells.map((v, i) => `<rect x="${40 + (i % 5) * 64}" y="${40 + Math.floor(i / 5) * 64}" width="56" height="56" rx="8" fill="${t.cells[v]}"/>`).join('')}</svg>`;
}

export default function AppToolSuitePage({
  params,
  searchParams,
}: {
  params: Promise<{ tool?: string[] }>;
  searchParams: Promise<{ username?: string; theme?: string }>;
}) {
  const resolvedParams = use(params);
  const resolvedSearch = use(searchParams);
  const activeTool = resolvedParams.tool?.[0] ?? 'skins';

  const [username, setUsername] = useState(resolvedSearch.username ?? 'Garvittt-API');
  const [themeId, setThemeId] = useState(resolvedSearch.theme ?? 'forest');
  const [profile, setProfile] = useState<GitHubProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readmeOpts, setReadmeOpts] = useState({ stats: true, langs: true, repos: true, skin: true });

  const theme = SKIN_THEMES.find((t) => t.id === themeId) ?? SKIN_THEMES[0]!;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://gitfront.app';

  async function loadUser(target: string) {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not load GitHub profile.');
        setProfile(null);
        return;
      }
      setProfile(data as GitHubProfileData);
    } catch {
      setError('Network error loading GitHub profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const clean = (resolvedSearch.username ?? 'Garvittt-API').trim();
    if (!clean) return;
    let active = true;
    fetch(`/api/github/${encodeURIComponent(clean)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Could not load GitHub profile.');
          setProfile(null);
          return;
        }
        setError(null);
        setProfile(data as GitHubProfileData);
      })
      .catch(() => {
        if (active) setError('Network error loading GitHub profile.');
      });
    return () => {
      active = false;
    };
  }, [resolvedSearch.username]);

  const toolTitle = TOOLS.find((t) => t[0] === activeTool)?.[1] ?? 'Profile skins';

  return (
    <div className="min-h-[75vh] overflow-hidden rounded-xl border border-line bg-surface md:grid md:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-surface p-4 md:border-b-0 md:border-r">
        <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink/50">10-Tool Suite</p>
        <nav className="mt-3 flex gap-1 overflow-x-auto md:flex-col" aria-label="Studio tools">
          {TOOLS.map(([slug, label]) => (
            <Link
              key={slug}
              href={`/app/${slug}?username=${encodeURIComponent(username)}&theme=${encodeURIComponent(theme.id)}`}
              className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeTool === slug ? 'bg-ink text-canvas' : 'hover:bg-canvas'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="p-5 md:p-8">
        <form
          className="mb-6 flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void loadUser(username);
          }}
        >
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-3 text-ink/40" />
            <input
              className="inp pl-9"
              aria-label="GitHub username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-p">Load</button>
        </form>

        <h1 className="mb-6 text-3xl font-bold">{toolTitle}</h1>

        {loading && <p className="text-sm text-ink/70">Loading @{username}…</p>}
        {error && <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        {!loading && !error && profile && (
          <>
            {activeTool === 'skins' && (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {SKIN_THEMES.map((t) => (
                  <div key={t.id}>
                    <SkinCard
                      login={profile.login}
                      name={profile.name || profile.login}
                      avatar={profile.avatarUrl}
                      stars={profile.totalStars}
                      followers={profile.followers}
                      reposCount={profile.repos.length}
                      t={t}
                    />
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        className={`btn-s ${t.id === theme.id ? '!border-ink' : ''}`}
                        onClick={() => setThemeId(t.id)}
                      >
                        {t.id === theme.id ? 'Selected' : `Use ${t.name}`}
                      </button>
                      <CopyBtn text={skinMd(origin, profile.login, t.id)} label="Copy block" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTool === 'readme' && (() => {
              const md = buildSimpleReadmeMd(origin, profile, theme, readmeOpts);
              return (
                <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
                  <div className="space-y-2 text-sm">
                    {(Object.keys(readmeOpts) as Array<keyof typeof readmeOpts>).map((k) => (
                      <label key={k} className="flex items-center gap-2 capitalize">
                        <input
                          type="checkbox"
                          checked={readmeOpts[k]}
                          onChange={(e) => setReadmeOpts({ ...readmeOpts, [k]: e.target.checked })}
                        />
                        {k}
                      </label>
                    ))}
                  </div>
                  <div>
                    <textarea className="inp h-96 font-mono" value={md} readOnly aria-label="Generated README" />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <CopyBtn text={md} />
                      <button type="button" className="btn-p" onClick={() => dl('README.md', md, 'text/markdown')}>
                        <Download size={15} /> Download README.md
                      </button>
                      <Link href={`/readme-builder?username=${encodeURIComponent(profile.login)}`} className="btn-s">
                        Open full 20-template Studio →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })()}

            {activeTool === 'avatar' && (() => {
              const svg = buildAvatarSvg(profile.login, theme);
              const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
              return (
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={dataUri} alt={`${profile.login} generated avatar`} className="h-64 w-64 rounded-full border border-line" />
                  <button type="button" className="btn-p mt-4" onClick={() => dl(`${profile.login}-avatar.svg`, svg, 'image/svg+xml')}>
                    <Download size={15} /> Download SVG
                  </button>
                </div>
              );
            })()}

            {activeTool === 'cards' && (
              <div className="grid gap-6 md:grid-cols-2">
                {(['stats', 'languages', 'game'] as const).map((kind) => (
                  <div key={kind}>
                    <h2 className="mb-2 text-lg font-bold capitalize">{kind === 'game' ? 'Activity' : kind} card</h2>
                    {kind === 'languages' ? (
                      <div className="rounded-xl p-5" style={{ background: theme.bg, color: theme.fg }}>
                        {profile.topLanguages.slice(0, 5).map((l) => (
                          <div key={l.language} className="mb-2 text-sm">
                            <div className="flex justify-between"><span>{l.language}</span><span>{l.repoCount}</span></div>
                            <div className="h-2 rounded" style={{ background: theme.accent, width: `${Math.max(8, l.percent)}%` }} />
                          </div>
                        ))}
                      </div>
                    ) : kind === 'game' ? (
                      <div className="rounded-xl p-5" style={{ background: theme.bg, color: theme.fg }}>
                        <ContributionGrid seed={`${profile.login}s`} t={theme} />
                      </div>
                    ) : (
                      <SkinCard
                        login={profile.login}
                        name={profile.name || profile.login}
                        avatar={profile.avatarUrl}
                        stars={profile.totalStars}
                        followers={profile.followers}
                        reposCount={profile.repos.length}
                        t={theme}
                      />
                    )}
                    <div className="mt-2">
                      <CopyBtn text={cardMd(origin, profile.login, theme.id, kind)} label="Copy markdown" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTool === 'wrapped' && (() => {
              const top = [...profile.repos].sort((a, b) => b.stargazersCount - a.stargazersCount)[0];
              const items = [
                ['Repositories', String(profile.repos.length)],
                ['Stars earned', String(profile.totalStars)],
                ['Top language', profile.topLanguages[0]?.language ?? '—'],
                ['Most starred', top?.name ?? '—'],
              ];
              return (
                <div className="grid gap-4 sm:grid-cols-2">
                  {items.map(([label, val]) => (
                    <div key={label} className="rounded-xl p-6" style={{ background: theme.bg, color: theme.fg }}>
                      <div className="text-sm opacity-70">{label}</div>
                      <div className="font-display text-4xl font-bold" style={{ color: theme.accent }}>{val}</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {(activeTool === 'portfolio' || activeTool === 'cases') && (() => {
              const cases = activeTool === 'cases';
              const list = [...profile.repos].sort((a, b) => b.stargazersCount - a.stargazersCount).slice(0, cases ? 3 : 6);
              return (
                <div className="grid gap-4 md:grid-cols-2">
                  {list.map((r) => (
                    <article key={r.id} className="rounded-xl border border-line bg-canvas p-5">
                      <h2 className="font-bold">{r.name}</h2>
                      <p className="mt-1 text-sm text-ink/70">{r.description || 'Add a description on GitHub to improve this entry.'}</p>
                      {cases && (
                        <dl className="mt-3 space-y-1 text-sm">
                          <dt className="font-medium">Problem</dt>
                          <dd className="text-ink/70">Describe who needed this and why.</dd>
                          <dt className="font-medium">Build</dt>
                          <dd className="text-ink/70">Built with {r.language || 'your stack'}.</dd>
                          <dt className="font-medium">Result</dt>
                          <dd className="text-ink/70">{r.stargazersCount} stars, {r.forksCount} forks.</dd>
                        </dl>
                      )}
                      <a className="mt-3 inline-block text-sm underline" href={r.htmlUrl} target="_blank" rel="noreferrer">
                        View on GitHub
                      </a>
                    </article>
                  ))}
                </div>
              );
            })()}

            {activeTool === 'insights' && (() => {
              const checks: Array<[string, boolean]> = [
                ['Bio filled in', Boolean(profile.bio)],
                ['10+ followers', profile.followers >= 10],
                ['3+ public repos', profile.repos.length >= 3],
                ['Repos have descriptions', profile.repos.filter((r) => r.description).length >= profile.repos.length / 2],
                ['At least 10 stars', profile.totalStars >= 10],
                ['Uses 2+ languages', profile.topLanguages.length >= 2],
              ];
              const score = Math.round((checks.filter((x) => x[1]).length / checks.length) * 100);
              return (
                <div>
                  <div className="font-display text-6xl font-bold text-gh">
                    {score}<span className="text-2xl text-ink/50">/100</span>
                  </div>
                  <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-canvas">
                    {checks.map(([label, ok]) => (
                      <li key={label} className="flex justify-between p-3 text-sm">
                        <span>{label}</span>
                        <span className={ok ? 'font-medium text-gh' : 'text-ink/50'}>{ok ? 'Done' : 'To do'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {activeTool === 'visualizer' && (() => {
              const top = [...profile.repos].sort((a, b) => b.stargazersCount - a.stargazersCount).slice(0, 8);
              const max = Math.max(1, ...top.map((r) => r.stargazersCount));
              return (
                <div className="grid gap-8 md:grid-cols-2">
                  <div>
                    <h2 className="mb-3 text-lg font-bold">Stars by repo</h2>
                    {top.map((r) => (
                      <div key={r.id} className="mb-2 text-sm">
                        <div className="flex justify-between"><span>{r.name}</span><span>{r.stargazersCount}</span></div>
                        <div className="h-2 rounded" style={{ background: theme.accent, width: `${Math.max(4, (r.stargazersCount / max) * 100)}%` }} />
                      </div>
                    ))}
                  </div>
                  <div>
                    <h2 className="mb-3 text-lg font-bold">Languages</h2>
                    {profile.topLanguages.map((l) => (
                      <div key={l.language} className="mb-2 flex justify-between text-sm">
                        <span>{l.language}</span>
                        <span>{l.repoCount} repos</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {activeTool === 'settings' && (
              <div className="max-w-md space-y-4">
                <label className="block text-sm">
                  Default theme
                  <select className="inp mt-1" value={theme.id} onChange={(e) => setThemeId(e.target.value)}>
                    {SKIN_THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </label>
                <p className="text-sm text-ink/60">
                  Manage saved revisions and billing in your <Link href="/dashboard" className="underline">Dashboard</Link>.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
