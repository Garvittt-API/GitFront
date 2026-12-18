/**
 * Self-hosted SVG card renderer for GitFront live README widgets.
 *
 * Generates crisp, themeable SVG cards (`stats`, `languages`, `devcard`, `game`)
 * from a developer's GitHub profile data. All dynamic strings are XML-escaped
 * so user-supplied GitHub data can never inject SVG/HTML markup.
 */
import type { GitHubProfileData } from '@/modules/github/types';
import { fmt } from '@/modules/readme/templates';

export type CardType = 'stats' | 'languages' | 'devcard' | 'game';

export type CardThemeId =
  | 'default'
  | 'dracula'
  | 'matrix'
  | 'ocean'
  | 'cyberpunk'
  | 'zen'
  | 'nord'
  | 'tokyo-night';

export interface CardTheme {
  id: CardThemeId;
  name: string;
  bg: string;
  bgSecondary: string;
  border: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
  accentSecondary: string;
}

export const CARD_THEMES: Record<CardThemeId, CardTheme> = {
  default: {
    id: 'default',
    name: 'GitFront Light',
    bg: '#ffffff',
    bgSecondary: '#f8fafc',
    border: '#e2e8f0',
    title: '#0f172a',
    text: '#1e293b',
    muted: '#64748b',
    accent: '#2563eb',
    accentSecondary: '#0ea5e9',
  },
  dracula: {
    id: 'dracula',
    name: 'Dracula',
    bg: '#282a36',
    bgSecondary: '#1e1f29',
    border: '#44475a',
    title: '#ff79c6',
    text: '#f8f8f2',
    muted: '#bd93f9',
    accent: '#50fa7b',
    accentSecondary: '#8be9fd',
  },
  matrix: {
    id: 'matrix',
    name: 'Matrix',
    bg: '#030b04',
    bgSecondary: '#071609',
    border: '#14532d',
    title: '#4ade80',
    text: '#bbf7d0',
    muted: '#22c55e',
    accent: '#00ff41',
    accentSecondary: '#10b981',
  },
  ocean: {
    id: 'ocean',
    name: 'Deep Ocean',
    bg: '#082f49',
    bgSecondary: '#0c4a6e',
    border: '#0369a1',
    title: '#38bdf8',
    text: '#f0f9ff',
    muted: '#7dd3fc',
    accent: '#0ea5e9',
    accentSecondary: '#22d3ee',
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    bg: '#0f0524',
    bgSecondary: '#1a0b3b',
    border: '#701a75',
    title: '#ff2a85',
    text: '#fdf4ff',
    muted: '#e879f9',
    accent: '#00f0ff',
    accentSecondary: '#facc15',
  },
  zen: {
    id: 'zen',
    name: 'Zen Minimal',
    bg: '#fafaf9',
    bgSecondary: '#f5f5f4',
    border: '#d6d3d1',
    title: '#1c1917',
    text: '#292524',
    muted: '#78716c',
    accent: '#57534e',
    accentSecondary: '#a8a29e',
  },
  nord: {
    id: 'nord',
    name: 'Nord',
    bg: '#2e3440',
    bgSecondary: '#3b4252',
    border: '#4c566a',
    title: '#88c0d0',
    text: '#eceff4',
    muted: '#d8dee9',
    accent: '#81a1c1',
    accentSecondary: '#a3be8c',
  },
  'tokyo-night': {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    bg: '#1a1b26',
    bgSecondary: '#24283b',
    border: '#414868',
    title: '#7aa2f7',
    text: '#c0caf5',
    muted: '#9aa5ce',
    accent: '#bb9af7',
    accentSecondary: '#7dcfff',
  },
};

export function resolveCardTheme(theme?: string | null): CardTheme {
  if (theme && Object.hasOwn(CARD_THEMES, theme)) {
    return CARD_THEMES[theme as CardThemeId];
  }
  return CARD_THEMES.dracula;
}

export function resolveCardType(type?: string | null): CardType {
  if (type === 'languages' || type === 'devcard' || type === 'game') return type;
  return 'stats';
}

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

function computeRank(gh: GitHubProfileData): string {
  const score = gh.totalStars * 3 + gh.followers * 2 + gh.publicRepos;
  if (score >= 5000) return 'S+';
  if (score >= 1000) return 'S';
  if (score >= 250) return 'A+';
  if (score >= 60) return 'A';
  if (score >= 15) return 'B+';
  return 'B';
}

function renderStatsSvg(gh: GitHubProfileData, t: CardTheme): string {
  const name = escapeXml(truncate(gh.name ?? gh.login, 26));
  const login = escapeXml(gh.login);
  const rank = computeRank(gh);
  const topLang = escapeXml(gh.topLanguages[0]?.language ?? 'Code');

  const rows = [
    { label: 'Public Repos', value: fmt(gh.publicRepos), x: 28, y: 82 },
    { label: 'Total Stars', value: fmt(gh.totalStars), x: 165, y: 82 },
    { label: 'Total Forks', value: fmt(gh.totalForks), x: 28, y: 136 },
    { label: 'Followers', value: fmt(gh.followers), x: 165, y: 136 },
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="180" viewBox="0 0 460 180" role="img" aria-label="${login} GitHub stats">
  <style>
    @keyframes pulseRing { 0%, 100% { stroke-opacity: 1; } 50% { stroke-opacity: 0.45; } }
    .rank-ring { animation: pulseRing 2.8s ease-in-out infinite; }
  </style>
  <rect x="0.5" y="0.5" width="459" height="179" rx="12" fill="${t.bg}" stroke="${t.border}" />
  <text x="28" y="34" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="16" font-weight="700" fill="${t.title}">${name}</text>
  <text x="28" y="52" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${t.muted}">@${login} · Top: ${topLang}</text>
  ${rows
    .map(
      (r) => `<text x="${r.x}" y="${r.y}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" fill="${t.muted}">${r.label}</text>
  <text x="${r.x}" y="${r.y + 22}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="20" font-weight="700" fill="${t.text}">${escapeXml(r.value)}</text>`,
    )
    .join('\n  ')}
  <circle class="rank-ring" cx="386" cy="96" r="38" fill="${t.bgSecondary}" stroke="${t.accent}" stroke-width="4" />
  <text x="386" y="103" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="24" font-weight="800" fill="${t.accent}">${rank}</text>
  <text x="386" y="150" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="10" fill="${t.muted}">GitFront Rank</text>
</svg>`;
}

function renderLanguagesSvg(gh: GitHubProfileData, t: CardTheme): string {
  const langs = gh.topLanguages.slice(0, 5);
  const login = escapeXml(gh.login);
  const barColors = [t.accent, t.accentSecondary, t.title, t.muted, '#f59e0b'];

  const bars = langs.length > 0
    ? langs
        .map((l, i) => {
          const y = 66 + i * 24;
          const width = Math.max(8, Math.round((l.percent / 100) * 260));
          const color = barColors[i % barColors.length]!;
          return `<text x="28" y="${y + 11}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" font-weight="600" fill="${t.text}">${escapeXml(truncate(l.language, 14))}</text>
  <rect x="140" y="${y}" width="260" height="12" rx="6" fill="${t.bgSecondary}" />
  <rect x="140" y="${y}" width="${width}" height="12" rx="6" fill="${color}" />
  <text x="434" y="${y + 11}" text-anchor="end" font-family="ui-monospace, SFMono-Regular, monospace" font-size="11" fill="${t.muted}">${l.percent}%</text>`;
        })
        .join('\n  ')
    : `<text x="28" y="88" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" fill="${t.muted}">No public language statistics yet.</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="196" viewBox="0 0 460 196" role="img" aria-label="${login} top languages">
  <rect x="0.5" y="0.5" width="459" height="195" rx="12" fill="${t.bg}" stroke="${t.border}" />
  <text x="28" y="34" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15" font-weight="700" fill="${t.title}">Top Languages · @${login}</text>
  ${bars}
</svg>`;
}

function renderDevCardSvg(gh: GitHubProfileData, t: CardTheme): string {
  const name = escapeXml(truncate(gh.name ?? gh.login, 28));
  const login = escapeXml(gh.login);
  const bio = escapeXml(truncate(gh.bio ?? 'Building software on GitHub.', 54));
  const pills = gh.topLanguages.slice(0, 3).map((l) => l.language);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="176" viewBox="0 0 460 176" role="img" aria-label="${login} developer card">
  <rect x="0.5" y="0.5" width="459" height="175" rx="12" fill="${t.bg}" stroke="${t.border}" />
  <rect x="0.5" y="0.5" width="8" height="175" rx="4" fill="${t.accent}" />
  <text x="28" y="38" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" font-weight="700" fill="${t.title}">${name}</text>
  <text x="28" y="58" font-family="ui-monospace, SFMono-Regular, monospace" font-size="12" fill="${t.accentSecondary}">github.com/${login}</text>
  <text x="28" y="84" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" fill="${t.text}">${bio}</text>
  ${pills
    .map((lang, i) => {
      const x = 28 + i * 108;
      return `<rect x="${x}" y="102" width="98" height="24" rx="12" fill="${t.bgSecondary}" stroke="${t.border}" />
  <text x="${x + 49}" y="118" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" font-weight="600" fill="${t.muted}">${escapeXml(truncate(lang, 11))}</text>`;
    })
    .join('\n  ')}
  <text x="28" y="154" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" fill="${t.muted}">${gh.publicRepos} repos · ${fmt(gh.totalStars)} stars · ${fmt(gh.followers)} followers</text>
</svg>`;
}

function renderGameGridSvg(gh: GitHubProfileData, t: CardTheme): string {
  const login = escapeXml(gh.login);
  const cols = 18;
  const rows = 5;
  const seed = (gh.totalStars + gh.publicRepos * 7 + gh.followers) || 17;
  const cells: string[] = [];

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const hash = ((c * 31 + r * 17 + seed) * 2654435761) >>> 0;
      const level = hash % 4;
      const fill = level === 0
        ? t.bgSecondary
        : level === 1
          ? `${t.accent}55`
          : level === 2
            ? `${t.accent}aa`
            : t.accent;
      const x = 28 + c * 22;
      const y = 64 + r * 18;
      cells.push(`<rect x="${x}" y="${y}" width="15" height="13" rx="3" fill="${fill}" />`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="176" viewBox="0 0 460 176" role="img" aria-label="${login} activity matrix">
  <rect x="0.5" y="0.5" width="459" height="175" rx="12" fill="${t.bg}" stroke="${t.border}" />
  <text x="28" y="34" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15" font-weight="700" fill="${t.title}">Activity Matrix · @${login}</text>
  <text x="432" y="34" text-anchor="end" font-family="ui-monospace, SFMono-Regular, monospace" font-size="11" fill="${t.muted}">${fmt(gh.totalStars)} ★ · ${gh.publicRepos} repos</text>
  ${cells.join('\n  ')}
</svg>`;
}

export function renderCardSvg(
  gh: GitHubProfileData,
  options: { type?: CardType; theme?: CardThemeId } = {},
): string {
  const type = resolveCardType(options.type);
  const theme = resolveCardTheme(options.theme);
  if (type === 'languages') return renderLanguagesSvg(gh, theme);
  if (type === 'devcard') return renderDevCardSvg(gh, theme);
  if (type === 'game') return renderGameGridSvg(gh, theme);
  return renderStatsSvg(gh, theme);
}

export function renderFallbackCardSvg(message: string, theme?: CardThemeId): string {
  const t = resolveCardTheme(theme);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="120" viewBox="0 0 460 120" role="img" aria-label="GitFront card">
  <rect x="0.5" y="0.5" width="459" height="119" rx="12" fill="${t.bg}" stroke="${t.border}" />
  <text x="28" y="46" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15" font-weight="700" fill="${t.title}">GitFront Live Card</text>
  <text x="28" y="74" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12" fill="${t.muted}">${escapeXml(truncate(message, 60))}</text>
</svg>`;
}
