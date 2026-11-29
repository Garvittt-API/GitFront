import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { SiteNav } from '@/components/site-nav';

export const metadata: Metadata = {
  title: 'GitFront — Developer Identity Platform',
  description:
    'Maintain one canonical developer profile and render it into a README and a portfolio.',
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
