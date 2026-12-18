/**
 * Static portfolio exporter: generates a self-contained HTML + CSS site
 * from a canonical ProfileDocument + GitHubProfileData, packaged as a ZIP.
 */
import type { ProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';
import { getPortfolioTemplate } from '@/modules/portfolio/templates';
import { fmt } from '@/modules/readme/templates';
import { createZipArchive } from '@/lib/zip';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeHref(url: string | null | undefined, fallback: string): string {
  if (!url) return fallback;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}

export function buildPortfolioZip(
  templateId: string,
  doc: ProfileDocument,
  gh: GitHubProfileData,
): Uint8Array {
  const template = getPortfolioTemplate(templateId) ?? getPortfolioTemplate('classic');
  const accent = template?.accent ?? '#2563eb';
  const isDark = templateId === 'terminal' || templateId === 'cyberpunk' || templateId === 'dracula' || templateId === 'ocean';
  const bg = templateId === 'terminal'
    ? '#050806'
    : templateId === 'dracula'
      ? '#282a36'
      : templateId === 'cyberpunk'
        ? '#0f0524'
        : templateId === 'ocean'
          ? '#082f49'
          : '#ffffff';
  const surface = isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const border = isDark ? 'rgba(255,255,255,0.14)' : '#e2e8f0';
  const fg = isDark ? '#f8fafc' : '#0f172a';
  const muted = isDark ? '#cbd5e1' : '#475569';

  const name = doc.identity.displayName || gh.name || gh.login;
  const headline = doc.headline || gh.bio || 'Software developer';
  const bio = doc.biography || gh.bio || '';
  const skills = doc.skills.length > 0 ? doc.skills.map((s) => s.name) : gh.topLanguages.map((l) => l.language);
  const authored = doc.projects.filter((p) => p.visibility === 'public');
  const projects = authored.length > 0
    ? authored.slice(0, 6).map((p) => ({
        title: p.title,
        description: p.description || '',
        url: safeHref(p.url, `https://github.com/${gh.login}`),
        tech: p.technologies,
      }))
    : gh.topRepos.slice(0, 6).map((r) => ({
        title: r.name,
        description: r.description ?? '',
        url: safeHref(r.htmlUrl, `https://github.com/${gh.login}`),
        tech: r.language ? [r.language] : [],
      }));

  const css = `:root {
  --bg: ${bg};
  --surface: ${surface};
  --border: ${border};
  --fg: ${fg};
  --muted: ${muted};
  --accent: ${accent};
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: var(--bg);
  color: var(--fg);
  line-height: 1.6;
}
.container { max-width: 900px; margin: 0 auto; padding: 48px 20px; }
header { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-bottom: 32px; }
.avatar { width: 84px; height: 84px; border-radius: 9999px; border: 2px solid var(--border); object-fit: cover; }
h1 { margin: 0; font-size: 2rem; line-height: 1.2; }
.subtitle { margin: 6px 0 0; color: var(--muted); }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 28px 0; }
.stat { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; text-align: center; }
.stat-value { font-size: 1.5rem; font-weight: 700; color: var(--accent); }
.stat-label { font-size: 0.75rem; color: var(--muted); }
.pills { display: flex; flex-wrap: wrap; gap: 8px; }
.pill { font-size: 0.85rem; padding: 4px 12px; border-radius: 9999px; border: 1px solid var(--border); background: var(--surface); }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
.card { display: block; text-decoration: none; color: inherit; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
.card:hover { border-color: var(--accent); }
.card h3 { margin: 0 0 8px; font-size: 1.05rem; }
.card p { margin: 0; font-size: 0.9rem; color: var(--muted); }
.tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.tag { font-size: 0.75rem; padding: 2px 8px; border-radius: 9999px; background: var(--bg); border: 1px solid var(--border); color: var(--accent); }
footer { margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--border); font-size: 0.85rem; color: var(--muted); }
a { color: var(--accent); }
`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(name)} — Portfolio</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="container">
    <header>
      <img class="avatar" src="${escapeHtml(gh.avatarUrl)}" alt="${escapeHtml(gh.login)}" />
      <div>
        <h1>${escapeHtml(name)}</h1>
        <p class="subtitle">${escapeHtml(headline)}</p>
        <p class="subtitle"><a href="https://github.com/${encodeURIComponent(gh.login)}" target="_blank" rel="noreferrer">@${escapeHtml(gh.login)}</a>${gh.location ? ` · ${escapeHtml(gh.location)}` : ''}</p>
      </div>
    </header>

    ${bio ? `<section><h2>About</h2><p>${escapeHtml(bio)}</p></section>` : ''}

    <section class="stats">
      <div class="stat"><div class="stat-value">${gh.publicRepos}</div><div class="stat-label">Repositories</div></div>
      <div class="stat"><div class="stat-value">${escapeHtml(fmt(gh.followers))}</div><div class="stat-label">Followers</div></div>
      <div class="stat"><div class="stat-value">${escapeHtml(fmt(gh.totalStars))}</div><div class="stat-label">Stars</div></div>
      <div class="stat"><div class="stat-value">${escapeHtml(fmt(gh.totalForks))}</div><div class="stat-label">Forks</div></div>
    </section>

    ${skills.length > 0 ? `<section><h2>Skills</h2><div class="pills">${skills.map((s) => `<span class="pill">${escapeHtml(s)}</span>`).join('')}</div></section>` : ''}

    <section style="margin-top: 28px;">
      <h2>Projects</h2>
      <div class="grid">
        ${projects
          .map(
            (p) => `<a class="card" href="${escapeHtml(p.url)}" target="_blank" rel="noreferrer">
          <h3>${escapeHtml(p.title)}</h3>
          ${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}
          ${p.tech.length > 0 ? `<div class="tags">${p.tech.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        </a>`,
          )
          .join('\n        ')}
      </div>
    </section>

    <footer>
      Generated with GitFront (${escapeHtml(template?.name ?? templateId)} theme).
    </footer>
  </main>
</body>
</html>
`;

  const readme = `# ${name} — Portfolio\n\nStatic portfolio exported from GitFront.\n\nDeploy by uploading \`index.html\` and \`styles.css\` to GitHub Pages, Netlify, Cloudflare Pages, or Vercel.\n`;

  return createZipArchive([
    { name: 'index.html', content: html },
    { name: 'styles.css', content: css },
    { name: 'README.md', content: readme },
  ]);
}
