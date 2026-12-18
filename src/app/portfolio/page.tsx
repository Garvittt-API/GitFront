import { Builder } from '@/components/builder';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';
import Link from 'next/link';

export const metadata = {
  title: 'Portfolio Templates — GitFront',
  description: 'Portfolio templates that load your real GitHub work.',
};

interface PortfolioPageProps {
  searchParams: Promise<{ username?: string; template?: string }>;
}

export default async function PortfolioPage({ searchParams }: PortfolioPageProps) {
  const params = await searchParams;
  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your GitHub deserves a portfolio of its own.</h1>
        <p className="mt-2 text-muted-foreground">
          Portfolio templates that load your real GitHub work. {PORTFOLIO_TEMPLATES.filter((t) => t.tier === 'free').length} are free to publish.
        </p>
      </div>

      <Builder
        key={`${params.username ?? ''}:${params.template ?? ''}`}
        studio="portfolio"
        initialUsername={params.username}
        initialTemplate={params.template}
      />

      <section>
        <h2 className="text-xl font-semibold">Portfolio library</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Each card is a live system. Enter a username above to see it with your GitHub profile.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_TEMPLATES.map((t) => (
            <Link
              key={t.id}
              href={`/portfolio?template=${t.id}${params.username ? `&username=${encodeURIComponent(params.username)}` : ''}`}
              className="rounded-xl border border-border bg-surface p-5 hover:border-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{t.name}</span>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {t.tier === 'free' ? 'Free' : 'Pro'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.tagline}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
