/**
 * README template registry.
 *
 * Each template is a pure function: (canonical ProfileDocument, imported
 * GitHub data) → Markdown. Templates render with the user's *real* GitHub
 * numbers (Gitskins parity). Rendering is deterministic — same input always
 * produces the same Markdown (golden-tested).
 *
 * User-authored content is escaped before interpolation so profile text can
 * never break the Markdown structure.
 */
import type { ProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Escape Markdown special characters in user-authored text. */
export function esc(text: string): string {
  return text.replace(/([\\`*_{}[\]()#+.!|<>-])/g, '\\$1');
}

/** Format a count: 1234 → "1.2k", 1234567 → "1.2M". */
export function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

function badge(label: string, value: string, color: string): string {
  const l = encodeURIComponent(label);
  const v = encodeURIComponent(value);
  return `![${label}](https://img.shields.io/badge/${l}-${v}-${color}?style=flat-square)`;
}

function statsCard(username: string, theme = 'default'): string {
  return `![GitHub Stats](https://github-readme-stats.vercel.app/api?username=${encodeURIComponent(username)}&show_icons=true&theme=${theme})`;
}

function topLangsCard(username: string, theme = 'default'): string {
  return `![Top Languages](https://github-readme-stats.vercel.app/api/top-langs/?username=${encodeURIComponent(username)}&layout=compact&theme=${theme})`;
}

function streakCard(username: string): string {
  return `![GitHub Streak](https://streak-stats.demolab.com?user=${encodeURIComponent(username)})`;
}

function profileViews(username: string): string {
  return `![Profile Views](https://komarev.com/ghpvc/?username=${encodeURIComponent(username)})`;
}

/** A text progress bar for language share, e.g. `███████░░░ TypeScript 70%`. */
function langBar(percent: number): string {
  const filled = Math.round((percent / 100) * 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}

function displayName(doc: ProfileDocument, gh: GitHubProfileData): string {
  return doc.identity.displayName || gh.name || gh.login;
}

function headline(doc: ProfileDocument, gh: GitHubProfileData): string {
  return doc.headline || gh.bio || 'Software developer';
}

function socialBadges(doc: ProfileDocument): string {
  const links = doc.socialLinks.filter((l) => l.visibility === 'public');
  if (links.length === 0) return '';
  return links
    .map((l) => `[![${esc(l.label ?? l.type)}](${l.url})](https://img.shields.io/badge/${encodeURIComponent(l.type)}-link-blue?style=flat-square)`)
    .join(' ');
}

function skillsLine(doc: ProfileDocument): string {
  if (doc.skills.length === 0) return '';
  return doc.skills.map((s) => `\`${esc(s.name)}\``).join(' · ');
}

function projectsTable(doc: ProfileDocument, gh: GitHubProfileData): string {
  const authored = doc.projects.filter((p) => p.visibility === 'public');
  const rows = authored.length > 0
    ? authored.slice(0, 6).map((p) => {
        const link = p.url ? `[${esc(p.title)}](${p.url})` : esc(p.title);
        const tech = p.technologies.length > 0 ? p.technologies.map(esc).join(', ') : '—';
        return `| ${link} | ${esc(p.description || '')} | ${tech} |`;
      })
    : gh.topRepos.slice(0, 6).map((r) => {
        const tech = r.language ?? '—';
        return `| [${esc(r.name)}](${r.htmlUrl}) | ${esc(r.description ?? '')} | ${tech} |`;
      });
  if (rows.length === 0) return '';
  return `| Project | Description | Stack |\n| --- | --- | --- |\n${rows.join('\n')}`;
}

function experienceList(doc: ProfileDocument): string {
  const items = doc.experience.filter((e) => e.visibility === 'public');
  if (items.length === 0) return '';
  return items
    .map((e) => {
      const dates = [e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' → ');
      const range = dates ? ` *(${dates})*` : '';
      return `- **${esc(e.role)}** @ ${esc(e.organization)}${range}${e.summary ? ` — ${esc(e.summary)}` : ''}`;
    })
    .join('\n');
}

function educationList(doc: ProfileDocument): string {
  const items = doc.education.filter((e) => e.visibility === 'public');
  if (items.length === 0) return '';
  return items
    .map((e) => `- **${esc(e.institution)}**${e.degree ? ` — ${esc(e.degree)}` : ''}${e.field ? `, ${esc(e.field)}` : ''}`)
    .join('\n');
}

function statsRow(gh: GitHubProfileData): string {
  return [
    badge('Repos', fmt(gh.publicRepos), 'blue'),
    badge('Followers', fmt(gh.followers), 'green'),
    badge('Stars', fmt(gh.totalStars), 'yellow'),
    badge('Forks', fmt(gh.totalForks), 'orange'),
  ].join(' ');
}

function languagesBlock(gh: GitHubProfileData): string {
  if (gh.topLanguages.length === 0) return '';
  return gh.topLanguages
    .slice(0, 5)
    .map((l) => `${langBar(l.percent)} ${esc(l.language)} ${l.percent}%`)
    .join('\n');
}

function footer(): string {
  return `\n---\n\n<p align="center">Generated with <a href="https://github.com/Garvittt-API/GitFront">GitFront</a></p>`;
}

// ---------------------------------------------------------------------------
// Template type
// ---------------------------------------------------------------------------

export type TemplateTier = 'free' | 'pro';
export type TemplateCategory = 'recruiter' | 'creative' | 'technical' | 'minimal';

export interface ReadmeTemplate {
  id: string;
  name: string;
  tagline: string;
  category: TemplateCategory;
  tier: TemplateTier;
  saves: number;
  render: (doc: ProfileDocument, gh: GitHubProfileData) => string;
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

const templates: ReadmeTemplate[] = [
  {
    id: 'recruiter',
    name: 'Recruiter',
    tagline: 'Clean, scannable, and professional — built to be read in 30 seconds.',
    category: 'recruiter',
    tier: 'free',
    saves: 128,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        statsRow(gh),
        ``,
        `## About`,
        ``,
        esc(doc.biography || gh.bio || 'Software developer building useful things.'),
        ``,
        `## Skills`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Featured Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Experience`,
        ``,
        experienceList(doc) || '—',
        ``,
        `## GitHub Stats`,
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        ``,
        `<p align="center">${topLangsCard(gh.login)}</p>`,
        ``,
        `## Connect`,
        ``,
        socialBadges(doc) || `[GitHub](https://github.com/${gh.login})`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'wow',
    name: 'Wow',
    tagline: '3D wordmark + ASCII portrait. Loud, memorable, unmistakably you.',
    category: 'creative',
    tier: 'pro',
    saves: 65,
    render: (doc, gh) => {
      const name = displayName(doc, gh).toUpperCase();
      const parts = [
        `<div align="center">`,
        ``,
        `# ${esc(name)}`,
        ``,
        `### ${esc(headline(doc, gh))}`,
        ``,
        `<img src="${gh.avatarUrl}" width="120" alt="${esc(gh.login)}" />`,
        ``,
        statsRow(gh),
        ``,
        `</div>`,
        ``,
        `## ✦ About`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## ✦ Skills`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## ✦ Selected Work`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## ✦ Activity`,
        ``,
        `<p align="center">${statsCard(gh.login, 'radical')}</p>`,
        ``,
        `<p align="center">${streakCard(gh.login)}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    tagline: 'Neofetch-style system readout. For developers who live in the shell.',
    category: 'technical',
    tier: 'free',
    saves: 41,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const langs = gh.topLanguages.slice(0, 4).map((l) => l.language).join(', ') || '—';
      const parts = [
        '```',
        `┌── ${esc(gh.login)}@github ──`,
        `│ OS:        GitHub Profile`,
        `│ Host:      ${esc(gh.location || 'Remote')}`,
        `│ Shell:     ${esc(headline(doc, gh))}`,
        `│ Repos:     ${gh.publicRepos}`,
        `│ Followers: ${gh.followers}`,
        `│ Stars:     ${gh.totalStars}`,
        `│ Langs:     ${esc(langs)}`,
        `│ Uptime:    since ${gh.createdAt.slice(0, 4)}`,
        '└────────────────────',
        '```',
        ``,
        `# ${esc(name)}`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## $ skills --list`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## $ projects --top`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## $ stats`,
        ``,
        `<p align="center">${statsCard(gh.login, 'tokyo-night')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'founder',
    name: 'Founder',
    tagline: 'Startup-pitch energy: mission, traction, and what you are building next.',
    category: 'recruiter',
    tier: 'pro',
    saves: 38,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `**${esc(headline(doc, gh))}**`,
        ``,
        statsRow(gh),
        ``,
        `## The Mission`,
        ``,
        esc(doc.biography || gh.bio || 'Building things people love.'),
        ``,
        `## Traction`,
        ``,
        `- **${fmt(gh.totalStars)}** stars earned across public work`,
        `- **${fmt(gh.followers)}** followers in the community`,
        `- **${gh.publicRepos}** public repositories shipped`,
        ``,
        `## What I'm Building`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Experience`,
        ``,
        experienceList(doc) || '—',
        ``,
        `## Let's Talk`,
        ``,
        socialBadges(doc) || `[GitHub](https://github.com/${gh.login})`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'showcase',
    name: 'Showcase',
    tagline: 'The full profile, one click. Every repo, every number, beautifully laid out.',
    category: 'creative',
    tier: 'free',
    saves: 23,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `<div align="center">`,
        ``,
        `# ${esc(name)}`,
        ``,
        `${esc(headline(doc, gh))}`,
        ``,
        `${profileViews(gh.login)}`,
        ``,
        `</div>`,
        ``,
        `## 📊 Stats`,
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        ``,
        `<p align="center">${topLangsCard(gh.login)}</p>`,
        ``,
        `## 🛠 Skills`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## 🚀 Featured Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## 📈 Activity`,
        ``,
        `<p align="center">${streakCard(gh.login)}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'signature',
    name: 'Signature',
    tagline: 'The full reference-style README. Nothing hidden, everything cited.',
    category: 'minimal',
    tier: 'pro',
    saves: 30,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `*${esc(headline(doc, gh))}*`,
        ``,
        `| Metric | Value |`,
        `| --- | --- |`,
        `| Repositories | ${gh.publicRepos} |`,
        `| Followers | ${fmt(gh.followers)} |`,
        `| Total stars | ${fmt(gh.totalStars)} |`,
        `| Total forks | ${fmt(gh.totalForks)} |`,
        `| On GitHub since | ${gh.createdAt.slice(0, 4)} |`,
        ``,
        `## Biography`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## Skills`,
        ``,
        skillsLine(doc) || '—',
        ``,
        `## Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Experience`,
        ``,
        experienceList(doc) || '—',
        ``,
        `## Education`,
        ``,
        educationList(doc) || '—',
        ``,
        `## Languages`,
        ``,
        '```',
        languagesBlock(gh),
        '```',
        ``,
        `## Connect`,
        ``,
        socialBadges(doc) || `[GitHub](https://github.com/${gh.login})`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'backend',
    name: 'Backend',
    tagline: 'Systems-minded and technical. APIs, scale, and the numbers behind them.',
    category: 'technical',
    tier: 'free',
    saves: 19,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        statsRow(gh),
        ``,
        `## Stack`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Services & Systems`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Experience`,
        ``,
        experienceList(doc) || '—',
        ``,
        `## Metrics`,
        ``,
        `<p align="center">${statsCard(gh.login, 'dark')}</p>`,
        ``,
        `<p align="center">${topLangsCard(gh.login, 'dark')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tagline: 'Less, but better. One screen, zero noise, all signal.',
    category: 'minimal',
    tier: 'free',
    saves: 52,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        esc(headline(doc, gh)),
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `${fmt(gh.publicRepos)} repos · ${fmt(gh.followers)} followers · ${fmt(gh.totalStars)} stars`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        projectsTable(doc, gh),
        ``,
        socialBadges(doc) || `[GitHub](https://github.com/${gh.login})`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'creative-dev',
    name: 'Creative Developer',
    tagline: 'A loud editorial hero: huge type, a skills ticker, and motion in every section.',
    category: 'creative',
    tier: 'pro',
    saves: 44,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const ticker = (skillsLine(doc) || gh.topLanguages.map((l) => l.language).join(' · ')).replace(/`/g, '');
      const parts = [
        `<div align="center">`,
        ``,
        `# ${esc(name)}`,
        ``,
        `### ${esc(headline(doc, gh))}`,
        ``,
        `<img src="${gh.avatarUrl}" width="100" alt="${esc(gh.login)}" />`,
        ``,
        `</div>`,
        ``,
        `> ${esc(ticker)}`,
        ``,
        `## Work`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Numbers`,
        ``,
        statsRow(gh),
        ``,
        `<p align="center">${statsCard(gh.login, 'radical')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'neofetch',
    name: 'Neofetch',
    tagline: 'ASCII portrait and system info, with links that work.',
    category: 'technical',
    tier: 'pro',
    saves: 30,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const langs = gh.topLanguages.slice(0, 3).map((l) => l.language).join(', ') || '—';
      const parts = [
        '```',
        `        ██████╗   ${esc(gh.login)}@github`,
        `       ██╔════╝   ─────────────`,
        `       ███████╗   OS: GitHub Profile`,
        `       ╚══██╔══╝   Host: ${esc(gh.location || 'Remote')}`,
        `          ██║      Shell: ${esc(headline(doc, gh))}`,
        `          ██║      Repos: ${gh.publicRepos}`,
        `          ███████╗ Followers: ${gh.followers}`,
        `          ╚══════╝ Stars: ${gh.totalStars}`,
        `                   Langs: ${esc(langs)}`,
        '```',
        ``,
        `# ${esc(name)}`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## Skills`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `<p align="center">${statsCard(gh.login, 'tokyo-night')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'character-sheet',
    name: 'Character Sheet',
    tagline: 'You as an RPG character. Every number real, every stat earned.',
    category: 'creative',
    tier: 'pro',
    saves: 22,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const level = Math.max(1, Math.floor(Math.log10(gh.totalStars + gh.followers + gh.publicRepos + 10)) + 1);
      const parts = [
        `# ⚔️ ${esc(name)} — Character Sheet`,
        ``,
        `**Class:** ${esc(headline(doc, gh))} · **Level:** ${level}`,
        ``,
        `| Stat | Value |`,
        `| --- | --- |`,
        `| Repositories | ${gh.publicRepos} |`,
        `| Followers (allies) | ${fmt(gh.followers)} |`,
        `| Stars (treasure) | ${fmt(gh.totalStars)} |`,
        `| Forks (forged) | ${fmt(gh.totalForks)} |`,
        ``,
        `## Skills (abilities)`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Quests (projects)`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Campaign history`,
        ``,
        experienceList(doc) || '—',
        ``,
        `<p align="center">${statsCard(gh.login, 'radical')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'activity-graph',
    name: 'Activity Graph',
    tagline: 'Your last 90 days as one glowing line, the peak day called out.',
    category: 'technical',
    tier: 'pro',
    saves: 2,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        statsRow(gh),
        ``,
        `## Activity`,
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        ``,
        `<p align="center">${streakCard(gh.login)}</p>`,
        ``,
        `## Languages`,
        ``,
        '```',
        languagesBlock(gh),
        '```',
        ``,
        `## Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'case-study',
    name: 'Case Study',
    tagline: 'An editorial README in chapters: serif hero, proof strip, project cards.',
    category: 'recruiter',
    tier: 'pro',
    saves: 1,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `*${esc(headline(doc, gh))}*`,
        ``,
        `## Chapter 1 — The Proof`,
        ``,
        `- **${fmt(gh.totalStars)}** stars · **${fmt(gh.followers)}** followers · **${gh.publicRepos}** repos`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## Chapter 2 — The Work`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Chapter 3 — The Record`,
        ``,
        experienceList(doc) || '—',
        ``,
        `## Chapter 4 — The Toolkit`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'pixel-studio',
    name: 'Pixel Studio',
    tagline: 'An animated pixel room: your weather, your commits, your languages.',
    category: 'creative',
    tier: 'pro',
    saves: 59,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        `<img src="${gh.avatarUrl}" width="80" alt="${esc(gh.login)}" />`,
        ``,
        statsRow(gh),
        ``,
        `## 🎮 Player Stats`,
        ``,
        `- **HP** (followers): ${fmt(gh.followers)}`,
        `- **MP** (repos): ${gh.publicRepos}`,
        `- **XP** (stars): ${fmt(gh.totalStars)}`,
        ``,
        `## 🗺 Quests`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## 🛠 Inventory`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `<p align="center">${statsCard(gh.login, 'tokyo-night')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'glass-neofetch',
    name: 'Glass Neofetch',
    tagline: 'Neofetch in a frosted README window, your photo beside the ASCII portrait.',
    category: 'technical',
    tier: 'pro',
    saves: 2,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const langs = gh.topLanguages.slice(0, 3).map((l) => l.language).join(', ') || '—';
      const parts = [
        `<div align="center">`,
        ``,
        `<img src="${gh.avatarUrl}" width="90" alt="${esc(gh.login)}" />`,
        ``,
        `</div>`,
        ``,
        '```',
        `┌─ README.md ──────────────┐`,
        `│ ${esc(gh.login)}@github        │`,
        `│ Repos: ${gh.publicRepos}  Stars: ${gh.totalStars} │`,
        `│ Langs: ${esc(langs)} │`,
        `└──────────────────────────┘`,
        '```',
        ``,
        `# ${esc(name)}`,
        ``,
        esc(doc.biography || gh.bio || ''),
        ``,
        `## Skills`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'competitive-programmer',
    name: 'Competitive Programmer',
    tagline: 'Live contest cards: solved by difficulty, rating, submissions.',
    category: 'technical',
    tier: 'pro',
    saves: 0,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        statsRow(gh),
        ``,
        `## Contest Profile`,
        ``,
        `- GitHub: [@${gh.login}](https://github.com/${gh.login})`,
        `- Repositories: ${gh.publicRepos} · Stars: ${fmt(gh.totalStars)}`,
        ``,
        `## Toolkit`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `## Solutions & Projects`,
        ``,
        projectsTable(doc, gh),
        ``,
        `<p align="center">${statsCard(gh.login, 'dark')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'achievement-shelf',
    name: 'Achievement Shelf',
    tagline: 'Your GitHub achievements as a lit trophy shelf, with tiers.',
    category: 'creative',
    tier: 'pro',
    saves: 0,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const tier = gh.totalStars >= 1000 ? 'Legendary' : gh.totalStars >= 100 ? 'Epic' : gh.totalStars >= 10 ? 'Rare' : 'Common';
      const parts = [
        `# 🏆 ${esc(name)}`,
        ``,
        `**Tier:** ${tier} · **${esc(headline(doc, gh))}**`,
        ``,
        `| Achievement | Progress |`,
        `| --- | --- |`,
        `| Star Collector | ${fmt(gh.totalStars)} stars |`,
        `| Community Builder | ${fmt(gh.followers)} followers |`,
        `| Prolific Author | ${gh.publicRepos} repos |`,
        `| Open Source Hero | ${fmt(gh.totalForks)} forks |`,
        ``,
        `## The Shelf`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Toolkit`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `<p align="center">${statsCard(gh.login, 'radical')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'now-streaming',
    name: 'Now Streaming',
    tagline: 'Your profile as a show: billboard hero, continue building, top on GitHub.',
    category: 'creative',
    tier: 'pro',
    saves: 0,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `# ▶ ${esc(name)}`,
        ``,
        `**Now streaming:** ${esc(headline(doc, gh))}`,
        ``,
        `## Continue Building`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Top on GitHub`,
        ``,
        statsRow(gh),
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        ``,
        `## Episode Guide (Experience)`,
        ``,
        experienceList(doc) || '—',
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'holo-card',
    name: 'Holo Card',
    tagline: 'A holographic collector card of you, then the whole collection in foil.',
    category: 'creative',
    tier: 'pro',
    saves: 27,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const parts = [
        `<div align="center">`,
        ``,
        `# ✨ ${esc(name)} ✨`,
        ``,
        `<img src="${gh.avatarUrl}" width="110" alt="${esc(gh.login)}" />`,
        ``,
        `**${esc(headline(doc, gh))}**`,
        ``,
        `</div>`,
        ``,
        `| Attribute | Value |`,
        `| --- | --- |`,
        `| Repos | ${gh.publicRepos} |`,
        `| Followers | ${fmt(gh.followers)} |`,
        `| Stars | ${fmt(gh.totalStars)} |`,
        `| Rarity | ${gh.totalStars >= 100 ? 'Holo Rare' : 'Foil'} |`,
        ``,
        `## The Collection`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Abilities`,
        ``,
        skillsLine(doc) || gh.topLanguages.map((l) => `\`${esc(l.language)}\``).join(' · '),
        ``,
        `<p align="center">${statsCard(gh.login, 'radical')}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
  {
    id: 'solar-system',
    name: 'Solar System',
    tagline: 'You are the sun; your languages orbit as planets.',
    category: 'creative',
    tier: 'pro',
    saves: 43,
    render: (doc, gh) => {
      const name = displayName(doc, gh);
      const planets = gh.topLanguages.slice(0, 5).map((l, i) => `- 🪐 **${esc(l.language)}** — ${l.percent}% of repos (orbit ${i + 1})`).join('\n') || '- 🪐 No orbits yet';
      const parts = [
        `# ☀️ ${esc(name)}`,
        ``,
        `> ${esc(headline(doc, gh))}`,
        ``,
        `## The System`,
        ``,
        planets,
        ``,
        `## Missions (projects)`,
        ``,
        projectsTable(doc, gh),
        ``,
        `## Gravity (stats)`,
        ``,
        statsRow(gh),
        ``,
        `<p align="center">${statsCard(gh.login)}</p>`,
        footer(),
      ];
      return parts.join('\n');
    },
  },
];

// ---------------------------------------------------------------------------
// Registry API
// ---------------------------------------------------------------------------

export const README_TEMPLATES: ReadmeTemplate[] = templates;

export function getTemplate(id: string): ReadmeTemplate | undefined {
  return templates.find((t) => t.id === id);
}

/** Render a README for the given template (falls back to `recruiter`). */
export function renderReadme(
  templateId: string,
  doc: ProfileDocument,
  gh: GitHubProfileData,
): string {
  const template = getTemplate(templateId) ?? getTemplate('recruiter') ?? templates[0]!;
  return template.render(doc, gh);
}
