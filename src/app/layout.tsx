import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { SiteNav } from '@/components/site-nav';

export const metadata: Metadata = {
  title: 'GitFront — GitHub README & Portfolio Studio',
  description:
    'Turn your public GitHub profile into a polished README and portfolio. Preview templates without signing in.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground">
        <ThemeProvider>
          <SiteNav />
          <main className="mx-auto max-w-5xl px-4 py-16">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
