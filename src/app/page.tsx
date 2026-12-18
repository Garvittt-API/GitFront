'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SKIN_THEMES, STUDIO_FEATURES } from '@/modules/studio/skins';
import { SkinCard } from '@/components/skin-card';

const plans = [
  ['Free', '$0', 'For trying it out', ['1 profile skin', 'README generator', '3 card embeds']],
  ['Pro', '$4.99', 'First month, then $12/mo', ['All skins and themes', 'Avatar, Wrapped, Portfolio', 'Unlimited cards', 'Live README Agent']],
  ['Pro Annual', '$49', 'Billed yearly (~$4.08/mo)', ['Everything in Pro', 'Two months free', 'Priority support']],
] as const;

const faq = [
  ['Does GitFront change my GitHub profile?', 'No. It creates assets and markdown that you paste into your own README.'],
  ['Do I need to log in with GitHub?', 'Not to preview. Public data loads from your username. Sign in to save, export, or publish.'],
  ['Where do the cards come from?', 'GitFront hosts them as self-hosted SVG images at /api/card/[username], so they render inside any README.'],
  ['Can I share my own README as a template?', 'Yes. Publish it to the community gallery credited to you, and at 20 uses you earn 1 month of Pro.'],
];

export default function HomePage() {
  const router = useRouter();
  const [username, setUsername] = useState('Garvittt-API');
  const [themeId, setThemeId] = useState('forest');
  const [open, setOpen] = useState(0);

  const theme = SKIN_THEMES.find((t) => t.id === themeId) ?? SKIN_THEMES[0]!;
  const cleanUser = username.trim() || 'Garvittt-API';

  return (
    <div className="flex flex-col gap-16">
      {/* Hero */}
      <section className="grid items-center gap-10 pb-8 pt-6 md:grid-cols-2">
        <div>
          <h1 className="text-5xl font-bold leading-[1.05] md:text-6xl">
            Your GitHub, beautifully told.
          </h1>
          <p className="mt-5 max-w-md text-lg text-ink/70">
            Enter a username. Get a skin, a README, an avatar, cards, and a portfolio in one theme.
          </p>
          <form
            className="mt-8 flex max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/app/skins?username=${encodeURIComponent(cleanUser)}&theme=${encodeURIComponent(theme.id)}`);
            }}
          >
            <input
              className="inp"
              aria-label="GitHub username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="GitHub username"
            />
            <button type="submit" className="btn-p shrink-0">
              Build my profile
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-ink/60">
            <span>No sign-in to preview</span>
            <span>·</span>
            <Link href={`/readme-builder?username=${encodeURIComponent(cleanUser)}`} className="font-medium text-ink underline">
              README Studio
            </Link>
            <Link href={`/portfolio?username=${encodeURIComponent(cleanUser)}`} className="font-medium text-ink underline">
              Portfolio Studio
            </Link>
          </div>
        </div>

        <div>
          <SkinCard
            login={cleanUser}
            name={cleanUser}
            stars={243}
            followers={17}
            reposCount={31}
            t={theme}
          />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Theme">
            {SKIN_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                aria-pressed={t.id === theme.id}
                className={`btn-s ${t.id === theme.id ? '!border-ink' : ''}`}
              >
                <i className="h-3 w-3 rounded-full" style={{ background: t.accent }} />
                {t.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Nine tools, one username */}
      <section id="features" className="-mx-5 border-y border-line bg-surface px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-xl text-3xl font-bold">Nine tools, one username</h2>
          <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {STUDIO_FEATURES.map(([title, desc]) => (
              <div key={title} className="border-t border-ink pt-3">
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-ink/70">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-4">
        <h2 className="text-3xl font-bold">From username to published in three steps</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            ['Enter a username', 'GitFront reads your public repos, stars and languages.'],
            ['Pick a theme', 'Every output follows the theme you choose.'],
            ['Copy and paste', 'Paste the markdown into your profile README or export a portfolio .zip.'],
          ].map((s, i) => (
            <li key={s[0]} className="flex gap-4">
              <span className="font-display text-4xl font-bold text-gh">{i + 1}</span>
              <div>
                <h3 className="font-bold">{s[0]}</h3>
                <p className="text-ink/70">{s[1]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section id="pricing" className="-mx-5 rounded-2xl bg-[#12171D] px-6 py-16 text-white">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold">Pricing</h2>
          <p className="mt-2 text-white/60">Preview every tool for free. Upgrade for unlimited exports and AI.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {plans.map(([name, price, sub, items]) => (
              <div
                key={name}
                className={`rounded-xl border p-6 ${name === 'Pro' ? 'border-[#2DA44E] bg-white/5' : 'border-white/15'}`}
              >
                <h3 className="text-xl font-bold">{name}</h3>
                <div className="mt-2 text-4xl font-bold">
                  {price}
                  <span className="text-sm font-normal text-white/60">{name === 'Pro Annual' ? '/yr' : '/mo'}</span>
                </div>
                <p className="mt-1 text-white/60">{sub}</p>
                <ul className="my-5 space-y-2 text-sm">
                  {items.map((x) => (
                    <li key={x}>✓ {x}</li>
                  ))}
                </ul>
                <Link href="/pricing" className="btn w-full bg-[#2DA44E] text-white hover:bg-white hover:text-[#12171D]">
                  Choose {name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto w-full max-w-3xl py-4">
        <h2 className="text-3xl font-bold">Questions</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {faq.map((q, i) => (
            <div key={q[0]}>
              <button
                type="button"
                className="flex w-full justify-between py-4 text-left font-medium"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                {q[0]}
                <span>{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <p className="pb-4 text-ink/70">{q[1]}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-ink/60">
        © {new Date().getFullYear()} GitFront ·{' '}
        <Link href="/readme-builder" className="underline">README Studio</Link> ·{' '}
        <Link href="/app/skins" className="underline">10-Tool Suite</Link> ·{' '}
        <Link href="/auth/signin" className="underline">Log in</Link>
      </footer>
    </div>
  );
}
