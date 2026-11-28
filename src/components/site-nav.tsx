import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/cn';

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors',
        'hover:bg-surface-muted hover:text-foreground',
      )}
    >
      {children}
    </Link>
  );
}

/** Top-level navigation. Static links; studio routes are added in later phases. */
export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <nav
        className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4"
        aria-label="Primary"
      >
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="rounded-md bg-primary px-2 py-1 text-sm font-bold text-primary-foreground">
            GitFront
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <NavLink href="/">Home</NavLink>
          <NavLink href="/api/health">Status</NavLink>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
