import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-6">
        <span className="inline-flex w-fit rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Foundation · Phase 3.1
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          GitFront
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          A developer identity platform. Maintain <strong>one canonical profile</strong> and
          render it into two first-class studios — a generated <strong>README</strong> and a
          hosted <strong>portfolio</strong> — from a single source of truth.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/health"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Check health
          </a>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>README Studio</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Render the canonical profile to a maintained <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs">README.md</code> with
            independent template and layout customization.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Portfolio Studio</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Render the canonical profile to a hosted, customizable web portfolio served from
            runtime routes, with its own independent customization.
          </CardContent>
        </Card>
      </section>

      <section className="rounded-lg border border-border bg-surface-muted p-5 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">
          Phase 3.1 scope: architecture closure + project foundation.
        </p>
        <p className="mt-2">
          This build delivers the Next.js App Router scaffold, TypeScript strict mode,
          Tailwind CSS, PostgreSQL + Drizzle (correct initial schema & migration), Zod, Auth.js
          prepared for GitHub OAuth, the canonical <code className="rounded bg-background px-1.5 py-0.5 text-xs">ProfileDocument</code> schema, the
          design foundation, and test infrastructure. Full studio features arrive in later phases.
        </p>
      </section>
    </div>
  );
}
