import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/cn';

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors',
        'hover:bg-surface-muted hover:text-foreground',
      )}
    >
      {children}
    </Link>
  );
}

/** Primary product navigation. */
export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <nav
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4"
        aria-label="Primary"
      >
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="rounded-md bg-primary px-2 py-1 text-sm font-bold text-primary-foreground">
            GitFront
          </span>
        </Link>
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
          <NavLink href="/readme-builder">README Studio</NavLink>
          <NavLink href="/portfolio">Portfolio</NavLink>
          <NavLink href="/community-templates">Community</NavLink>
          <NavLink href="/marketplace">Marketplace</NavLink>
          <NavLink href="/pricing">Pricing</NavLink>
          <NavLink href="/dashboard">Dashboard</NavLink>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
