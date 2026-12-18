import Link from 'next/link';
import { README_TEMPLATES } from '@/modules/readme/templates';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';

const steps = [
  {
    n: '01',
    title: 'Type a username',
    body: 'GitFront reads the public profile: repositories, languages, stars and activity. Nothing to install, no sign-in to preview.',
  },
  {
    n: '02',
    title: 'Pick a template',
    body: 'Every template renders with your real numbers, and the best fit for your profile comes first. Switch in a click.',
  },
  {
    n: '03',
    title: 'Get both',
    body: 'The same data becomes a README with live stats and a portfolio site at one live link.',
  },
  {
    n: '04',
    title: 'Export safely',
    body: 'Copy or download your README now. Pull-request publishing on your profile repository is a follow-up integration; nothing should change on GitHub without your approval.',
  },
];

const faqs = [
  {
    q: 'Is GitFront free?',
    a: 'Yes. Preview every README and portfolio template for free, with no credit card. A free account saves your work and includes a monthly README export allowance.',
  },
  {
    q: 'Do I need to sign in to try it?',
    a: 'No. Type any public GitHub username to preview. You sign in with GitHub when you save, export, or publish.',
  },
  {
    q: 'What does the one-time payment get me?',
    a: 'One README, published, copied or downloaded with every Pro visual the template uses, for a single payment. No subscription.',
  },
  {
    q: 'Can I share my own README as a template?',
    a: 'Yes. Publish it to the community gallery credited to you, and once 20 people build their README with your template you get 1 month of Pro.',
  },
  {
    q: 'Does it change my GitHub?',
    a: 'Only when you choose Publish to GitHub, and then as a pull request on your profile repository. Nothing merges until you approve it.',
  },
  {
    q: 'Do the stats stay up to date?',
    a: 'Yes. Stat cards in your README are live images that refresh as your activity changes.',
  },
];

export default function HomePage() {
  const readmePreview = README_TEMPLATES.slice(0, 6);
  const portfolioPreview = PORTFOLIO_TEMPLATES.slice(0, 4);

  return (
    <div className="flex flex-col gap-20">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 pt-8 text-center">
        <span className="inline-flex rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          20 README templates · no sign-in needed
        </span>
        <h1 className="max-w-3xl text-5xl font-bold tracking-tight sm:text-6xl">
          Your GitHub, beautifully told.
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Turn the work you already pushed into a README and a portfolio,{' '}
          <em>in a minute</em>
        </p>
        <form action="/readme-builder" method="get" className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
          <input
            name="username"
            placeholder="Enter your GitHub username"
            className="h-12 flex-1 rounded-md border border-border bg-surface px-4 text-base outline-none focus:border-primary"
            aria-label="GitHub username"
          />
          <button
            type="submit"
            className="h-12 rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Try it with your username
          </button>
        </form>
        <p className="text-sm text-muted-foreground">
          No sign-in to preview · Free to start ·{' '}
          <Link href="/marketplace" className="underline">Browse the marketplace</Link>
        </p>
      </section>

      {/* How it works */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight">From one username. To everything.</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-sm font-semibold text-primary">{s.n}</p>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Template showcase */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-bold tracking-tight">Start from a design people actually ship</h2>
          <Link href="/readme-builder" className="text-sm font-medium text-primary hover:underline">
            Browse templates →
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {readmePreview.map((t) => (
            <Link
              key={t.id}
              href={`/readme-builder?template=${t.id}`}
              className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{t.name}</span>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {t.tier === 'free' ? 'Free' : 'Pro'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.tagline}</p>
              <p className="mt-3 text-xs text-muted-foreground">README · {t.category} · {t.saves} saves</p>
            </Link>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {portfolioPreview.map((t) => (
            <Link
              key={t.id}
              href={`/portfolio?template=${t.id}`}
              className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{t.name}</span>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {t.tier === 'free' ? 'Free' : 'Pro'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.tagline}</p>
              <p className="mt-3 text-xs text-muted-foreground">Portfolio</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight">Everything your profile can be.</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/community-templates" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">Community templates</h3>
            <p className="mt-1 text-sm text-muted-foreground">Browse sample designs; public sharing and creator credits are coming with the community backend.</p>
          </Link>
          <Link href="/marketplace" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">Marketplace preview</h3>
            <p className="mt-1 text-sm text-muted-foreground">Explore example portfolio listings; purchases and seller payouts need the marketplace backend.</p>
          </Link>
          <Link href="/readme-agent" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">README Agent</h3>
            <p className="mt-1 text-sm text-muted-foreground">AI drafting becomes available when an LLM provider is configured; the template studio works without one.</p>
          </Link>
          <Link href="/portfolio" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">Publish a portfolio</h3>
            <p className="mt-1 text-sm text-muted-foreground">At one live link, on desktop and phone.</p>
          </Link>
          <Link href="/pricing" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">One-time README tier</h3>
            <p className="mt-1 text-sm text-muted-foreground">The planned $1.99 option; checkout activates after Stripe setup.</p>
          </Link>
          <Link href="/readme-builder" className="rounded-xl border border-border bg-surface p-5 hover:border-primary">
            <h3 className="font-semibold">Live stat cards</h3>
            <p className="mt-1 text-sm text-muted-foreground">Stats that refresh as your activity changes.</p>
          </Link>
        </div>
      </section>

      {/* Pricing */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight">Simple pricing</h2>
        <p className="mt-2 text-muted-foreground">
          Preview both builders <strong>for free</strong>. Pay only when you want{' '}
          <strong>every template</strong> and the <strong>AI tools</strong>.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-6">
            <p className="text-sm font-medium text-muted-foreground">Free</p>
            <p className="mt-2 text-4xl font-bold">$0</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Preview every README and portfolio template, save a draft, and export within a monthly allowance.
            </p>
            <Link href="/auth/signin" className="mt-5 inline-block rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              Start free
            </Link>
          </div>
          <div className="rounded-xl border-2 border-primary bg-surface p-6">
            <p className="text-sm font-medium text-primary">Pro</p>
            <p className="mt-2 text-4xl font-bold">$4.99<span className="text-base font-normal text-muted-foreground"> first month</span></p>
            <p className="mt-3 text-sm text-muted-foreground">
              Then $12/month. Every template, premium visuals and the AI tools. Cancel anytime.
            </p>
            <Link href="/pricing" className="mt-5 inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Go Pro
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <p className="text-sm font-medium text-muted-foreground">Pro Annual</p>
            <p className="mt-2 text-4xl font-bold">$49<span className="text-base font-normal text-muted-foreground">/year</span></p>
            <p className="mt-3 text-sm text-muted-foreground">
              The same Pro for about $4.08 a month, billed once a year.
            </p>
            <Link href="/pricing" className="mt-5 inline-block rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              Go yearly
            </Link>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          <strong>Just one README?</strong> Publish it for $1.99, once. No subscription.{' '}
          <Link href="/pricing" className="underline">Compare all plans</Link>
        </p>
      </section>

      {/* FAQ */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight">Questions, answered</h2>
        <div className="mt-6 flex flex-col gap-3">
          {faqs.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-surface p-5">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="rounded-2xl border border-border bg-surface-muted p-10 text-center">
        <h2 className="text-3xl font-bold tracking-tight">Your whole GitHub, told from one username</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Type a username and GitFront reads the public profile. Preview a README or a
          portfolio in seconds, change the template and tone, and publish with one click.
        </p>
        <Link
          href="/readme-builder"
          className="mt-6 inline-block rounded-md bg-primary px-6 py-3 font-medium text-primary-foreground hover:opacity-90"
        >
          Start building
        </Link>
      </section>
    </div>
  );
}
