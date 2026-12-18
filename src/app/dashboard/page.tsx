import { auth } from '@/auth';
import { DashboardWorkspace } from '@/components/dashboard-workspace';
import Link from 'next/link';

export const metadata = {
  title: 'Dashboard — GitFront',
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 pt-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Sign in to see saved drafts, revision history, and published work.</p>
        <Link
          href="/auth/signin?callbackUrl=/dashboard"
          className="rounded-md bg-primary px-6 py-3 font-medium text-primary-foreground hover:opacity-90"
        >
          Sign in with GitHub
        </Link>
      </div>
    );
  }

  return <DashboardWorkspace name={session.user.name ?? session.user.email ?? 'developer'} />;
}
