/**
 * Portfolio template registry.
 *
 * Each portfolio template is a React component that renders the canonical
 * ProfileDocument + imported GitHub data into a hosted web portfolio.
 * Served from runtime routes (`/p/[handle]` and the builder preview).
 */
import Image from 'next/image';
import type { ProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';
import { fmt } from '@/modules/readme/templates';

export interface PortfolioTemplate {
  id: string;
  name: string;
  tagline: string;
  tier: 'free' | 'pro';
  /** Accent color used by the template chrome. */
  accent: string;
  Component: React.ComponentType<{
    doc: ProfileDocument;
    gh: GitHubProfileData;
  }>;
}

function nameOf(doc: ProfileDocument, gh: GitHubProfileData): string {
  return doc.identity.displayName || gh.name || gh.login;
}

function headlineOf(doc: ProfileDocument, gh: GitHubProfileData): string {
  return doc.headline || gh.bio || 'Software developer';
}

function skillsOf(doc: ProfileDocument, gh: GitHubProfileData): string[] {
  if (doc.skills.length > 0) return doc.skills.map((s) => s.name);
  return gh.topLanguages.map((l) => l.language);
}

function projectsOf(doc: ProfileDocument, gh: GitHubProfileData) {
  const authored = doc.projects.filter((p) => p.visibility === 'public');
  if (authored.length > 0) {
    return authored.slice(0, 6).map((p) => ({
      title: p.title,
      description: p.description || '',
      url: p.url || `https://github.com/${gh.login}`,
      tech: p.technologies,
      stars: null as number | null,
    }));
  }
  return gh.topRepos.slice(0, 6).map((r) => ({
    title: r.name,
    description: r.description ?? '',
    url: r.htmlUrl,
    tech: r.language ? [r.language] : [],
    stars: r.stargazersCount,
  }));
}

function Stats({ gh }: { gh: GitHubProfileData }) {
  const stats = [
    { label: 'Repositories', value: String(gh.publicRepos) },
    { label: 'Followers', value: fmt(gh.followers) },
    { label: 'Stars', value: fmt(gh.totalStars) },
    { label: 'Forks', value: fmt(gh.totalForks) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border border-border bg-surface p-4 text-center">
          <div className="text-2xl font-bold">{s.value}</div>
          <div className="text-xs text-muted-foreground">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

function ProjectCards({
  doc,
  gh,
  accent,
}: {
  doc: ProfileDocument;
  gh: GitHubProfileData;
  accent: string;
}) {
  const projects = projectsOf(doc, gh);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {projects.map((p) => (
        <a
          key={p.title}
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="group rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold group-hover:text-primary">{p.title}</h3>
            {p.stars !== null && (
              <span className="text-xs text-muted-foreground">★ {fmt(p.stars)}</span>
            )}
          </div>
          {p.description && (
            <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
          )}
          {p.tech.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.tech.map((t) => (
                <span
                  key={t}
                  className="rounded-full px-2 py-0.5 text-xs"
                  style={{ backgroundColor: `${accent}1a`, color: accent }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </a>
      ))}
    </div>
  );
}

function Skills({ doc, gh, accent }: { doc: ProfileDocument; gh: GitHubProfileData; accent: string }) {
  const skills = skillsOf(doc, gh);
  return (
    <div className="flex flex-wrap gap-2">
      {skills.map((s) => (
        <span
          key={s}
          className="rounded-full border border-border px-3 py-1 text-sm"
          style={{ borderColor: `${accent}55` }}
        >
          {s}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Template components
// ---------------------------------------------------------------------------

function ClassicPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#2563eb';
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <header className="flex flex-col items-center gap-4 text-center">
        <Image src={gh.avatarUrl} alt={gh.login} width={96} height={96} unoptimized className="h-24 w-24 rounded-full" />
        <h1 className="text-4xl font-bold tracking-tight">{nameOf(doc, gh)}</h1>
        <p className="text-lg text-muted-foreground">{headlineOf(doc, gh)}</p>
        <a
          href={`https://github.com/${gh.login}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-md px-4 py-2 text-sm font-medium text-white"
          style={{ backgroundColor: accent }}
        >
          View on GitHub
        </a>
      </header>
      <section className="mt-10">
        <Stats gh={gh} />
      </section>
      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">Skills</h2>
        <Skills doc={doc} gh={gh} accent={accent} />
      </section>
      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">Projects</h2>
        <ProjectCards doc={doc} gh={gh} accent={accent} />
      </section>
    </div>
  );
}

function MotionPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#7c3aed';
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <header className="text-center">
        <p className="text-sm font-medium uppercase tracking-widest" style={{ color: accent }}>
          {headlineOf(doc, gh)}
        </p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight sm:text-6xl">{nameOf(doc, gh)}</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          {doc.biography || gh.bio || ''}
        </p>
      </header>
      <section className="mt-12">
        <Stats gh={gh} />
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-semibold">Selected Work</h2>
        <ProjectCards doc={doc} gh={gh} accent={accent} />
      </section>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-semibold">Toolkit</h2>
        <Skills doc={doc} gh={gh} accent={accent} />
      </section>
    </div>
  );
}

function EditorialPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#b45309';
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <header className="border-b-4 border-double border-border pb-8 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
          The {nameOf(doc, gh)} Edition
        </p>
        <h1 className="mt-3 font-serif text-5xl font-bold">{nameOf(doc, gh)}</h1>
        <p className="mt-2 font-serif italic text-muted-foreground">{headlineOf(doc, gh)}</p>
      </header>
      <section className="mt-8">
        <Stats gh={gh} />
      </section>
      <section className="mt-8">
        <h2 className="mb-4 font-serif text-2xl font-semibold">Featured Stories</h2>
        <ProjectCards doc={doc} gh={gh} accent={accent} />
      </section>
      <section className="mt-8">
        <h2 className="mb-4 font-serif text-2xl font-semibold">In This Issue</h2>
        <Skills doc={doc} gh={gh} accent={accent} />
      </section>
    </div>
  );
}

function MinimalPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#0f172a';
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">{nameOf(doc, gh)}</h1>
        <p className="mt-1 text-muted-foreground">{headlineOf(doc, gh)}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          {gh.publicRepos} repos · {fmt(gh.followers)} followers · {fmt(gh.totalStars)} stars
        </p>
      </header>
      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Skills</h2>
        <Skills doc={doc} gh={gh} accent={accent} />
      </section>
      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Projects</h2>
        <ProjectCards doc={doc} gh={gh} accent={accent} />
      </section>
    </div>
  );
}

function TerminalPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#16a34a';
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 font-mono">
      <div className="rounded-xl border border-border bg-surface p-6">
        <p style={{ color: accent }}>$ whoami</p>
        <h1 className="mt-2 text-3xl font-bold">{nameOf(doc, gh)}</h1>
        <p className="mt-1 text-muted-foreground">{headlineOf(doc, gh)}</p>
        <p className="mt-4 text-sm">
          repos: {gh.publicRepos} · followers: {gh.followers} · stars: {gh.totalStars}
        </p>
        <p className="mt-6" style={{ color: accent }}>$ skills --list</p>
        <div className="mt-2">
          <Skills doc={doc} gh={gh} accent={accent} />
        </div>
        <p className="mt-6" style={{ color: accent }}>$ ls ./projects</p>
        <div className="mt-2">
          <ProjectCards doc={doc} gh={gh} accent={accent} />
        </div>
      </div>
    </div>
  );
}

function SpotlightPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#dc2626';
  const projects = projectsOf(doc, gh);
  const featured = projects[0];
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <header className="flex flex-col items-center gap-4 text-center">
        <Image src={gh.avatarUrl} alt={gh.login} width={112} height={112} unoptimized className="h-28 w-28 rounded-2xl" />
        <h1 className="text-4xl font-bold tracking-tight">{nameOf(doc, gh)}</h1>
        <p className="text-lg" style={{ color: accent }}>{headlineOf(doc, gh)}</p>
      </header>
      {featured && (
        <section className="mt-10 rounded-2xl border-2 p-8 text-center" style={{ borderColor: accent }}>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>
            Featured
          </p>
          <h2 className="mt-2 text-2xl font-bold">{featured.title}</h2>
          <p className="mt-2 text-muted-foreground">{featured.description}</p>
          <a
            href={featured.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block rounded-md px-4 py-2 text-sm font-medium text-white"
            style={{ backgroundColor: accent }}
          >
            View project
          </a>
        </section>
      )}
      <section className="mt-10">
        <Stats gh={gh} />
      </section>
      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">More Work</h2>
        <ProjectCards doc={doc} gh={gh} accent={accent} />
      </section>
    </div>
  );
}

function ResumePortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  const accent = '#334155';
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <header className="border-b border-border pb-6">
        <h1 className="text-3xl font-bold">{nameOf(doc, gh)}</h1>
        <p className="mt-1 text-muted-foreground">{headlineOf(doc, gh)}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          <a href={`https://github.com/${gh.login}`} className="underline">
            github.com/{gh.login}
          </a>
          {gh.location ? ` · ${gh.location}` : ''}
        </p>
      </header>
      <section className="mt-6">
        <h2 className="text-lg font-semibold">Summary</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {doc.biography || gh.bio || 'Software developer.'}
        </p>
      </section>
      <section className="mt-6">
        <h2 className="text-lg font-semibold">Skills</h2>
        <div className="mt-2">
          <Skills doc={doc} gh={gh} accent={accent} />
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-lg font-semibold">Projects</h2>
        <div className="mt-2">
          <ProjectCards doc={doc} gh={gh} accent={accent} />
        </div>
      </section>
      <section className="mt-6">
        <h2 className="text-lg font-semibold">GitHub</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {gh.publicRepos} repositories · {fmt(gh.followers)} followers · {fmt(gh.totalStars)} stars earned
        </p>
      </section>
    </div>
  );
}

function ThemedDarkPortfolio({
  doc,
  gh,
  bg,
  cardBg,
  border,
  titleColor,
  accent,
  muted,
  badgeText,
}: {
  doc: ProfileDocument;
  gh: GitHubProfileData;
  bg: string;
  cardBg: string;
  border: string;
  titleColor: string;
  accent: string;
  muted: string;
  badgeText: string;
}) {
  const projects = projectsOf(doc, gh);
  const skills = skillsOf(doc, gh);
  return (
    <div className="px-6 py-12" style={{ backgroundColor: bg, color: '#f8fafc' }}>
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-center gap-6">
          <Image
            src={gh.avatarUrl}
            alt={gh.login}
            width={88}
            height={88}
            unoptimized
            className="h-22 w-22 rounded-2xl object-cover"
            style={{ border: `2px solid ${accent}` }}
          />
          <div>
            <span
              className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {badgeText}
            </span>
            <h1 className="mt-2 text-3xl font-bold" style={{ color: titleColor }}>
              {nameOf(doc, gh)}
            </h1>
            <p className="mt-1 text-base" style={{ color: muted }}>
              {headlineOf(doc, gh)}
            </p>
          </div>
        </header>

        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Repositories', value: String(gh.publicRepos) },
            { label: 'Followers', value: fmt(gh.followers) },
            { label: 'Stars', value: fmt(gh.totalStars) },
            { label: 'Forks', value: fmt(gh.totalForks) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-4 text-center"
              style={{ backgroundColor: cardBg, border: `1px solid ${border}` }}
            >
              <div className="text-2xl font-bold" style={{ color: accent }}>{stat.value}</div>
              <div className="text-xs" style={{ color: muted }}>{stat.label}</div>
            </div>
          ))}
        </section>

        {skills.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold" style={{ color: titleColor }}>Stack</h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full px-3 py-1 text-xs font-medium"
                  style={{ backgroundColor: cardBg, border: `1px solid ${border}`, color: muted }}
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="mb-4 text-lg font-semibold" style={{ color: titleColor }}>Projects</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <a
                key={p.title}
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl p-5 transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: cardBg, border: `1px solid ${border}` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold" style={{ color: accent }}>{p.title}</h3>
                  {p.stars !== null && (
                    <span className="text-xs" style={{ color: muted }}>★ {fmt(p.stars)}</span>
                  )}
                </div>
                {p.description && (
                  <p className="mt-2 text-sm" style={{ color: muted }}>{p.description}</p>
                )}
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function DraculaPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  return (
    <ThemedDarkPortfolio
      doc={doc}
      gh={gh}
      bg="#282a36"
      cardBg="#1e1f29"
      border="#44475a"
      titleColor="#ff79c6"
      accent="#50fa7b"
      muted="#bd93f9"
      badgeText="Dracula Skin"
    />
  );
}

function OceanPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  return (
    <ThemedDarkPortfolio
      doc={doc}
      gh={gh}
      bg="#082f49"
      cardBg="#0c4a6e"
      border="#0369a1"
      titleColor="#38bdf8"
      accent="#22d3ee"
      muted="#bae6fd"
      badgeText="Deep Ocean"
    />
  );
}

function CyberpunkPortfolio({ doc, gh }: { doc: ProfileDocument; gh: GitHubProfileData }) {
  return (
    <ThemedDarkPortfolio
      doc={doc}
      gh={gh}
      bg="#0f0524"
      cardBg="#1a0b3b"
      border="#701a75"
      titleColor="#ff2a85"
      accent="#00f0ff"
      muted="#e879f9"
      badgeText="Cyberpunk HUD"
    />
  );
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const PORTFOLIO_TEMPLATES: PortfolioTemplate[] = [
  { id: 'classic', name: 'Classic', tagline: 'Clean and professional. The safe choice.', tier: 'free', accent: '#2563eb', Component: ClassicPortfolio },
  { id: 'motion-studio', name: 'Motion Canvas', tagline: 'Bold type, generous whitespace, kinetic energy.', tier: 'free', accent: '#7c3aed', Component: MotionPortfolio },
  { id: 'editorial', name: 'Kinetic Editorial', tagline: 'A magazine for your work. Serif, rules, and rhythm.', tier: 'pro', accent: '#b45309', Component: EditorialPortfolio },
  { id: 'minimal', name: 'Minimal', tagline: 'One screen, zero noise, all signal.', tier: 'free', accent: '#0f172a', Component: MinimalPortfolio },
  { id: 'terminal', name: 'Terminal', tagline: 'Your profile as a shell session.', tier: 'free', accent: '#16a34a', Component: TerminalPortfolio },
  { id: 'dracula', name: 'Dracula', tagline: 'Dark developer classic with neon accents.', tier: 'free', accent: '#50fa7b', Component: DraculaPortfolio },
  { id: 'ocean', name: 'Deep Ocean', tagline: 'Cool deep-sea gradients for builders.', tier: 'pro', accent: '#22d3ee', Component: OceanPortfolio },
  { id: 'cyberpunk', name: 'Cyberpunk HUD', tagline: 'High-contrast synthwave portfolio skin.', tier: 'pro', accent: '#00f0ff', Component: CyberpunkPortfolio },
  { id: 'spotlight', name: 'Spotlight', tagline: 'One featured project, front and center.', tier: 'pro', accent: '#dc2626', Component: SpotlightPortfolio },
  { id: 'resume-page', name: 'One-Page Résumé', tagline: 'Recruiter-ready. Print-friendly. Scannable.', tier: 'free', accent: '#334155', Component: ResumePortfolio },
];

export function getPortfolioTemplate(id: string): PortfolioTemplate | undefined {
  return PORTFOLIO_TEMPLATES.find((t) => t.id === id);
}
