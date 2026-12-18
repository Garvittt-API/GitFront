import type { Metadata } from 'next';
import { Bricolage_Grotesque, IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { SiteNav } from '@/components/site-nav';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display-token',
  display: 'swap',
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body-token',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono-token',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GitFront — GitHub README & Portfolio Studio',
  description:
    'Turn your public GitHub profile into a skin, a README, an avatar, cards, and a portfolio in one theme.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${ibmPlex.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-gh focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <SiteNav />
          <main id="main-content" className="mx-auto max-w-6xl px-5 py-10">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
