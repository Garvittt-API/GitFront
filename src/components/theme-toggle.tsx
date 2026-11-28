'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  // The mounted check avoids a hydration mismatch before next-themes resolves
  // the system theme. This setState-in-effect is the standard next-themes
  // pattern and is intentionally allowed.
  const [mounted, setMounted] = React.useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setMounted(true), []);

  const current = resolvedTheme ?? theme;
  const next = current === 'dark' ? 'light' : 'dark';

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
    >
      {mounted ? (current === 'dark' ? '🌙 Dark' : '☀️ Light') : 'Theme'}
    </Button>
  );
}
