import Link from 'next/link';

export const metadata = {
  title: 'Pricing — GitFront',
  description: 'Simple pricing: free preview, Pro subscription, or one-time README publish.',
};

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    features: [
      'Preview every README and portfolio template',
      'Save a draft',
      '3 README exports per month',
    ],
    cta: 'Start free',
    href: '/auth/signin?callbackUrl=/dashboard',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$4.99',
    period: 'first month, then $12/month',
    features: [
      'Every template, including Pro visuals',
      'Live README Agent (AI tools)',
      'Unlimited README exports and saved revisions',
      'Priority support',
      'Cancel anytime',
    ],
    cta: 'Go Pro',
    href: '/api/checkout?plan=monthly',
    featured: true,
  },
  {
    name: 'Pro Annual',
    price: '$49',
    period: 'per year (~$4.08/month)',
    features: [
      'Everything in Pro',
      'Two months free vs monthly billing',
      'Billed once a year',
    ],
    cta: 'Go yearly',
    href: '/api/checkout?plan=annual',
    featured: false,
  },
  {
    name: 'One README',
    price: '$1.99',
    period: 'once, no subscription',
    features: [
      'Publish one README with every Pro visual the template uses',
      'Copied or downloaded',
      'No subscription',
    ],
    cta: 'Publish one README',
    href: '/api/checkout?plan=one-time',
    featured: false,
  },
];

interface PricingPageProps {
  searchParams: Promise<{ billing?: string }>;
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
  const params = await searchParams;
  return (
    <div className="flex flex-col gap-10">
      {params.billing === 'unavailable' && (
        <p role="status" className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          Checkout is not connected in this preview. You can still use the README and portfolio studios; configure Stripe to enable payments.
        </p>
      )}
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">Simple pricing</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Preview both builders <strong>for free</strong>. Pay only when you want{' '}
          <strong>every template</strong> and the <strong>AI tools</strong>.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          These are the planned product tiers. Checkout is disabled until Stripe is configured.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`rounded-xl border bg-surface p-6 ${p.featured ? 'border-2 border-primary' : 'border-border'}`}
          >
            <p className="text-sm font-medium text-muted-foreground">{p.name}</p>
            <p className="mt-2 text-3xl font-bold">{p.price}</p>
            <p className="text-sm text-muted-foreground">{p.period}</p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-success">✓</span> {f}
                </li>
              ))}
            </ul>
            {p.href.startsWith('/api/') ? (
              <a
                href={p.href}
                className={`mt-6 inline-block rounded-md px-4 py-2 text-sm font-medium ${p.featured ? 'bg-primary text-primary-foreground hover:opacity-90' : 'border border-border hover:bg-surface-muted'}`}
              >
                {p.cta}
              </a>
            ) : (
              <Link
                href={p.href}
                className={`mt-6 inline-block rounded-md px-4 py-2 text-sm font-medium ${p.featured ? 'bg-primary text-primary-foreground hover:opacity-90' : 'border border-border hover:bg-surface-muted'}`}
              >
                {p.cta}
              </Link>
            )}
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="font-semibold">Compare all plans</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-4 font-medium">Feature</th>
                <th className="py-2 pr-4 font-medium">Free</th>
                <th className="py-2 pr-4 font-medium">Pro</th>
                <th className="py-2 font-medium">One README</th>
              </tr>
            </thead>
            <tbody className="text-muted-foreground">
              <tr className="border-b border-border"><td className="py-2 pr-4">Preview all templates</td><td className="py-2 pr-4">✓</td><td className="py-2 pr-4">✓</td><td className="py-2">✓</td></tr>
              <tr className="border-b border-border"><td className="py-2 pr-4">Pro templates</td><td className="py-2 pr-4">—</td><td className="py-2 pr-4">✓</td><td className="py-2">✓ (one)</td></tr>
              <tr className="border-b border-border"><td className="py-2 pr-4">README exports</td><td className="py-2 pr-4">3/month</td><td className="py-2 pr-4">Unlimited</td><td className="py-2">1</td></tr>
              <tr className="border-b border-border"><td className="py-2 pr-4">AI README Agent</td><td className="py-2 pr-4">—</td><td className="py-2 pr-4">✓</td><td className="py-2">—</td></tr>
              <tr><td className="py-2 pr-4">Marketplace selling</td><td className="py-2 pr-4">✓</td><td className="py-2 pr-4">✓</td><td className="py-2">✓</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
