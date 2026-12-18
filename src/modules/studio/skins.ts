import type { GitHubProfileData } from '@/modules/github/types';

export type SkinTheme = {
  id: string;
  name: string;
  bg: string;
  fg: string;
  accent: string;
  cells: string[];
};

export const SKIN_THEMES: SkinTheme[] = [
  { id: 'forest', name: 'Forest', bg: '#0D1F17', fg: '#E6F4EA', accent: '#3FB950', cells: ['#16301F', '#0E4429', '#006D32', '#26A641', '#39D353'] },
  { id: 'paper', name: 'Paper', bg: '#FFFFFF', fg: '#1F2328', accent: '#2DA44E', cells: ['#EBEDF0', '#9BE9A8', '#40C463', '#30A14E', '#216E39'] },
  { id: 'dusk', name: 'Dusk', bg: '#1B1730', fg: '#EDE9FE', accent: '#A78BFA', cells: ['#2A2450', '#4C3A99', '#6D4FD6', '#8B6CF0', '#C4B5FD'] },
  { id: 'ember', name: 'Ember', bg: '#231510', fg: '#FFEDE5', accent: '#FB923C', cells: ['#3A2016', '#7A3412', '#C2540A', '#F97316', '#FDBA74'] },
  { id: 'ocean', name: 'Ocean', bg: '#0B1B2B', fg: '#E0F2FE', accent: '#38BDF8', cells: ['#12304A', '#0C4A6E', '#0284C7', '#38BDF8', '#BAE6FD'] },
  { id: 'mono', name: 'Mono', bg: '#F4F4F2', fg: '#111111', accent: '#111111', cells: ['#E4E4E0', '#C4C4BE', '#8E8E86', '#55554F', '#111111'] },
];

export function seeded(seed: string, n = 98): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Array.from({ length: n }, () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return Math.abs(h >>> 13) % 5;
  });
}

export function cardMd(origin: string, u: string, themeId: string, kind: 'stats' | 'languages' | 'game' = 'stats') {
  return `[![${u} ${kind} card](${origin}/api/card/${encodeURIComponent(u)}?type=${kind}&theme=${encodeURIComponent(themeId)})](${origin}/p/${encodeURIComponent(u)})`;
}

export function skinMd(origin: string, u: string, themeId: string) {
  return `[![GitFront profile skin](${origin}/api/card/${encodeURIComponent(u)}?type=devcard&theme=${encodeURIComponent(themeId)})](${origin}/p/${encodeURIComponent(u)})`;
}

export function buildSimpleReadmeMd(
  origin: string,
  p: GitHubProfileData,
  t: SkinTheme,
  opts: { stats: boolean; langs: boolean; repos: boolean; skin: boolean },
) {
  let s = `# Hi, I'm ${p.name || p.login} 👋\n\n${p.bio || 'I build software and write about it.'}\n\n`;
  if (opts.skin) s += `${skinMd(origin, p.login, t.id)}\n\n`;
  if (opts.stats) s += `## Stats\n\n${cardMd(origin, p.login, t.id, 'stats')}\n\n`;
  if (opts.langs && p.topLanguages.length) {
    s += `## Languages\n\n${p.topLanguages.slice(0, 6).map((l) => `- ${l.language} (${l.repoCount} repos)`).join('\n')}\n\n`;
  }
  if (opts.repos) {
    const top = [...p.repos].sort((a, b) => b.stargazersCount - a.stargazersCount).slice(0, 4);
    s += `## Projects\n\n${top.map((r) => `- [${r.name}](${r.htmlUrl}) — ${r.description || 'No description yet'} ★ ${r.stargazersCount}`).join('\n')}\n`;
  }
  return s;
}

export const STUDIO_FEATURES: Array<[string, string]> = [
  ['Profile skins', 'Pick a theme and get a full profile header that matches it.'],
  ['README generator', 'Build a profile README from your real repos and stats.'],
  ['Theme-matched avatar', 'Download an avatar in the same palette as your skin.'],
  ['Premium cards', 'Stats, language and activity cards you embed with one line.'],
  ['GitHub Wrapped', 'A yearly recap of your repos, stars and languages.'],
  ['Portfolio builder', 'Turn your best repos into hosted or .zip portfolio sites.'],
  ['Case studies', 'Write up a project with problem, build and result.'],
  ['Profile insights', 'See what a recruiter sees and what to fix first.'],
  ['Repo visualizer', 'Charts of languages, stars and activity per repo.'],
];
