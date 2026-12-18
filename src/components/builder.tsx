'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createEmptyProfileDocument, ProfileDocumentSchema, type ProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';
import { README_TEMPLATES, renderReadme } from '@/modules/readme/templates';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';
import { cn } from '@/lib/cn';

type Studio = 'readme' | 'portfolio';

interface BuilderProps {
  studio: Studio;
  initialUsername?: string;
  initialTemplate?: string;
}

const DEMO_PROFILE: GitHubProfileData = {
  login: 'dev-demo',
  name: 'Alex Morgan',
  avatarUrl: 'https://github.com/identicons/dev-demo.png',
  bio: 'Full-stack developer building thoughtful tools for the web.',
  location: 'Remote',
  blog: null,
  email: null,
  twitterUsername: null,
  company: null,
  followers: 284,
  following: 96,
  publicRepos: 18,
  publicGists: 4,
  totalStars: 126,
  totalForks: 32,
  topLanguages: [
    { language: 'TypeScript', percent: 55.6, repoCount: 10 },
    { language: 'Python', percent: 27.8, repoCount: 5 },
    { language: 'Go', percent: 16.6, repoCount: 3 },
  ],
  topRepos: [
    {
      id: 1,
      name: 'ship-it',
      fullName: 'dev-demo/ship-it',
      description: 'A tiny deployment dashboard for side projects.',
      htmlUrl: 'https://github.com/dev-demo/ship-it',
      homepage: null,
      language: 'TypeScript',
      stargazersCount: 72,
      forksCount: 18,
      fork: false,
      archived: false,
      topics: ['nextjs', 'typescript'],
      createdAt: '2024-01-10T00:00:00Z',
      updatedAt: '2025-03-20T00:00:00Z',
    },
    {
      id: 2,
      name: 'tiny-queue',
      fullName: 'dev-demo/tiny-queue',
      description: 'A small, dependency-light job queue.',
      htmlUrl: 'https://github.com/dev-demo/tiny-queue',
      homepage: null,
      language: 'Go',
      stargazersCount: 54,
      forksCount: 14,
      fork: false,
      archived: false,
      topics: ['go', 'queue'],
      createdAt: '2023-07-02T00:00:00Z',
      updatedAt: '2025-02-11T00:00:00Z',
    },
  ],
  repos: [],
  createdAt: '2021-06-01T00:00:00Z',
  fetchedAt: '2025-03-20T00:00:00Z',
};

function projectsFromGitHub(profile: GitHubProfileData): ProfileDocument['projects'] {
  return profile.topRepos.map((repo) => ({
    id: `github-${repo.id}`,
    title: repo.name,
    description: repo.description ?? '',
    url: repo.htmlUrl,
    technologies: repo.language ? [repo.language] : [],
    highlight: false,
    source: 'imported' as const,
    visibility: 'public' as const,
  }));
}

export function Builder({ studio, initialUsername = '', initialTemplate }: BuilderProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername);
  const [gh, setGh] = useState<GitHubProfileData | null>(null);
  const [baseDocument, setBaseDocument] = useState<ProfileDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [savedRevisionId, setSavedRevisionId] = useState<string | null>(null);
  const [publishedPath, setPublishedPath] = useState<string | null>(null);
  const templates = studio === 'readme' ? README_TEMPLATES : PORTFOLIO_TEMPLATES;
  const defaultTemplate = studio === 'readme' ? 'recruiter' : 'classic';
  const [templateId, setTemplateId] = useState(() => {
    if (initialTemplate && templates.some((template) => template.id === initialTemplate)) {
      return initialTemplate;
    }
    return defaultTemplate;
  });
  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState('');
  const [projects, setProjects] = useState<ProfileDocument['projects']>([]);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [newProjectUrl, setNewProjectUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const doc = useMemo(() => {
    if (!gh) return null;
    const base = baseDocument ?? createEmptyProfileDocument(
      '00000000-0000-4000-8000-000000000000',
      {
        displayName: displayName || gh.name || gh.login,
        handle: gh.login,
      },
    );
    const skillList = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, i) => ({ id: `skill-${i}`, name }));
    return {
      ...base,
      identity: {
        ...base.identity,
        displayName: displayName || gh.name || gh.login,
        handle: gh.login,
      },
      headline: headline || gh.bio || '',
      biography: bio || gh.bio || '',
      skills: skillList,
      projects,
      readme: { ...base.readme, templateId: studio === 'readme' ? templateId : base.readme.templateId },
      portfolio: { ...base.portfolio, templateId: studio === 'portfolio' ? templateId : base.portfolio.templateId },
    };
  }, [gh, baseDocument, displayName, headline, bio, skills, projects, studio, templateId]);

  const markdown = useMemo(() => {
    if (studio !== 'readme' || !doc || !gh) return '';
    return renderReadme(templateId, doc, gh);
  }, [studio, templateId, doc, gh]);

  const PortfolioComponent = useMemo(() => {
    if (studio !== 'portfolio' || !doc || !gh) return null;
    const t = PORTFOLIO_TEMPLATES.find((x) => x.id === templateId) ?? PORTFOLIO_TEMPLATES[0]!;
    return t.Component;
  }, [studio, templateId, doc, gh]);

  function loadDemoProfile() {
    setUsername(DEMO_PROFILE.login);
    setGh(DEMO_PROFILE);
    setProjects(projectsFromGitHub(DEMO_PROFILE));
    setBaseDocument(null);
    setSavedRevisionId(null);
    setPublishedPath(null);
    setSaveMessage(null);
    setDisplayName(DEMO_PROFILE.name ?? DEMO_PROFILE.login);
    setHeadline(DEMO_PROFILE.bio ?? '');
    setBio(DEMO_PROFILE.bio ?? '');
    setSkills(DEMO_PROFILE.topLanguages.map((language) => language.language).join(', '));
    setError(null);
  }

  async function loadProfile(e: React.FormEvent) {
    e.preventDefault();
    const name = username.trim();
    if (!name) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/${encodeURIComponent(name)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not load profile');
        setGh(null);
        return;
      }
      setGh(data as GitHubProfileData);
      setProjects(projectsFromGitHub(data as GitHubProfileData));
      setBaseDocument(null);
      setSavedRevisionId(null);
      setPublishedPath(null);
      setDisplayName(data.name ?? '');
      setHeadline(data.bio ?? '');
      setBio(data.bio ?? '');
      setSkills(data.topLanguages.map((l: { language: string }) => l.language).join(', '));
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function exportMarkdown(): Promise<string | null> {
    setSaveMessage(null);
    try {
      const response = await fetch('/api/export/readme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markdown, templateId }),
      });
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return null;
      }
      if (!response.ok) {
        const result = await response.json();
        setSaveMessage(result.error ?? 'README export is unavailable.');
        return null;
      }
      return await response.text();
    } catch {
      setSaveMessage('Could not export the README. Check your connection and try again.');
      return null;
    }
  }

  async function download() {
    const exported = await exportMarkdown();
    if (!exported) return;
    const blob = new Blob([exported], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    const exported = await exportMarkdown();
    if (!exported) return;
    try {
      await navigator.clipboard.writeText(exported);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSaveMessage('Clipboard access was blocked. Use Download README.md instead.');
    }
  }

  async function saveDraft() {
    if (!doc) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: doc, ...(savedRevisionId ? { expectedRevisionId: savedRevisionId } : {}) }),
      });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) {
        setSaveMessage(result.error ?? 'Could not save this draft.');
        return;
      }
      setSavedRevisionId(result.revision.id);
      setPublishedPath(null);
      setSaveMessage(`Draft saved as revision ${result.revision.revisionNumber}.`);
    } catch {
      setSaveMessage('Could not reach GitFront. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function publishProfile() {
    if (!savedRevisionId) {
      setSaveMessage('Save a draft before publishing.');
      return;
    }
    setPublishing(true);
    setSaveMessage(null);
    try {
      const response = await fetch('/api/profile/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: true }),
      });
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok) {
        setSaveMessage(result.error ?? 'Could not publish this profile.');
        return;
      }
      setPublishedPath(result.url);
      setSaveMessage('Your portfolio is live.');
    } catch {
      setSaveMessage('Could not reach GitFront. Check your connection and try again.');
    } finally {
      setPublishing(false);
    }
  }

  async function loadSavedDraft() {
    setLoading(true);
    setSaveMessage(null);
    try {
      const response = await fetch('/api/profile');
      const result = await response.json();
      if (response.status === 401) {
        const callbackUrl = `${window.location.pathname}${window.location.search}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }
      if (!response.ok || !result.profile?.document) {
        setSaveMessage(result.error ?? 'No saved draft was found.');
        return;
      }
      const parsed = ProfileDocumentSchema.safeParse(result.profile.document);
      if (!parsed.success) {
        setSaveMessage('The saved draft is not compatible with this builder.');
        return;
      }
      const saved = parsed.data;
      setBaseDocument(saved);
      setProjects(saved.projects);
      setUsername(saved.identity.handle);
      setDisplayName(saved.identity.displayName);
      setHeadline(saved.headline);
      setBio(saved.biography);
      setSkills(saved.skills.map((skill) => skill.name).join(', '));
      setSavedRevisionId(result.profile.currentRevisionId);
      setPublishedPath(result.profile.status === 'published' ? `/p/${encodeURIComponent(result.profile.slug)}` : null);
      const persistedTemplate = studio === 'readme' ? saved.readme.templateId : saved.portfolio.templateId;
      if (persistedTemplate && templates.some((item) => item.id === persistedTemplate)) setTemplateId(persistedTemplate);

      try {
        const githubResponse = await fetch(`/api/github/${encodeURIComponent(saved.identity.handle)}`);
        if (githubResponse.ok) {
          setGh(await githubResponse.json() as GitHubProfileData);
        } else {
          throw new Error('GitHub profile unavailable');
        }
      } catch {
        setGh({
          ...DEMO_PROFILE,
          login: saved.identity.handle,
          name: saved.identity.displayName,
          avatarUrl: saved.identity.avatarUrl || `https://github.com/identicons/${encodeURIComponent(saved.identity.handle)}.png`,
          bio: saved.biography || saved.headline || null,
          location: saved.identity.location || null,
          topLanguages: saved.skills.map((skill) => ({ language: skill.name, percent: 0, repoCount: 0 })),
          topRepos: [],
          repos: [],
          publicRepos: saved.projects.length,
        });
      }
      setSaveMessage('Saved draft loaded.');
    } catch {
      setSaveMessage('Could not load the saved draft.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Username import */}
      <form onSubmit={loadProfile} className="flex flex-col gap-3 sm:flex-row">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Enter your GitHub username (e.g. torvalds)"
          className="h-12 flex-1 rounded-md border border-border bg-surface px-4 text-base outline-none focus:border-primary"
          aria-label="GitHub username"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-md bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Reading profile…' : 'Read my profile'}
        </button>
      </form>
      <p className="-mt-5 text-sm text-muted-foreground">
        GitHub profile import requires the GitHub API to be reachable.{' '}
        <button type="button" onClick={loadDemoProfile} className="font-medium text-primary underline underline-offset-2">
          Try a sample profile instead
        </button>
        {' '}— sample data, no sign-in.
      </p>
      {error && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      {gh && doc && (
        <>
          {/* Profile summary */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface p-4">
            <Image src={gh.avatarUrl} alt={gh.login} width={56} height={56} unoptimized className="h-14 w-14 rounded-full" />
            <div>
              <p className="font-semibold">
                {gh.name ?? gh.login} <span className="font-normal text-muted-foreground">@{gh.login}</span>
                {gh.login === DEMO_PROFILE.login && (
                  <span className="ml-2 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">Demo data</span>
                )}
              </p>
              <p className="text-sm text-muted-foreground">
                {gh.publicRepos} repos · {gh.followers} followers · {gh.totalStars} stars
                {gh.location ? ` · ${gh.location}` : ''}
              </p>
            </div>
          </div>

          {/* Customize */}
          <div className="grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Display name
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3 outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Headline
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3 outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              Bio
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                className="rounded-md border border-border bg-background px-3 py-2 outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              Skills (comma-separated)
              <input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3 outline-none focus:border-primary"
              />
            </label>
            <div className="sm:col-span-2">
              <h3 className="text-sm font-medium">Featured projects</h3>
              <p className="mt-1 text-xs text-muted-foreground">Choose which public repositories appear. You can also add a project that isn’t on GitHub.</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {gh.topRepos.map((repo) => {
                  const entry = projects.find((project) => project.id === `github-${repo.id}`);
                  return (
                    <label key={repo.id} className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={entry ? entry.visibility !== 'private' : false}
                        onChange={(event) => {
                          setProjects((current) => {
                            const id = `github-${repo.id}`;
                            const existing = current.find((project) => project.id === id);
                            if (existing) return current.map((project) => project.id === id
                              ? { ...project, visibility: event.target.checked ? 'public' : 'private' }
                              : project);
                            if (!event.target.checked) return current;
                            const imported = projectsFromGitHub({ ...gh, topRepos: [repo] })[0];
                            return imported ? [...current, imported] : current;
                          });
                        }}
                        className="mt-1 accent-primary"
                      />
                      <span><strong>{repo.name}</strong><span className="block text-xs text-muted-foreground">{repo.description || repo.language || 'GitHub repository'}</span></span>
                    </label>
                  );
                })}
              </div>
              <form
                className="mt-3 grid gap-2 sm:grid-cols-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const title = newProjectTitle.trim();
                  if (!title) return;
                  setProjects((current) => [...current, {
                    id: `project-${crypto.randomUUID()}`,
                    title,
                    description: newProjectDescription.trim(),
                    url: newProjectUrl.trim() || '',
                    technologies: [],
                    highlight: true,
                    source: 'authored',
                    visibility: 'public',
                  }]);
                  setNewProjectTitle('');
                  setNewProjectDescription('');
                  setNewProjectUrl('');
                }}
              >
                <input value={newProjectTitle} onChange={(event) => setNewProjectTitle(event.target.value)} placeholder="Project name" className="h-10 rounded-md border border-border bg-background px-3 text-sm" />
                <input value={newProjectDescription} onChange={(event) => setNewProjectDescription(event.target.value)} placeholder="Short description" className="h-10 rounded-md border border-border bg-background px-3 text-sm" />
                <div className="flex gap-2">
                  <input value={newProjectUrl} onChange={(event) => setNewProjectUrl(event.target.value)} placeholder="https://… (optional)" className="h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-sm" />
                  <button type="submit" className="h-10 shrink-0 rounded-md border border-border px-3 text-sm hover:bg-surface-muted">Add</button>
                </div>
              </form>
              {projects.filter((project) => project.visibility === 'public').map((project) => (
                <div key={project.id} className="mt-2 flex items-center justify-between gap-2 rounded-md bg-surface-muted px-3 py-2 text-sm">
                  <span>{project.title}{project.source === 'authored' && <span className="ml-2 text-xs text-muted-foreground">Custom</span>}</span>
                  <button type="button" onClick={() => setProjects((current) => current.filter((item) => item.id !== project.id))} className="text-xs text-danger underline">Remove</button>
                </div>
              ))}
            </div>
          </div>

          {/* Template gallery */}
          <div>
            <h2 className="mb-3 text-lg font-semibold">
              Templates <span className="text-sm font-normal text-muted-foreground">· {templates.length} of {templates.length}</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(t.id)}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-colors',
                    templateId === t.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-surface hover:border-primary/50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{t.name}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium',
                        t.tier === 'free'
                          ? 'bg-success/15 text-success'
                          : 'bg-warning/15 text-warning',
                      )}
                    >
                      {t.tier === 'free' ? 'Free' : 'Pro'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{t.tagline}</p>
                  {'saves' in t && (
                    <p className="mt-2 text-xs text-muted-foreground">{t.saves} saves</p>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4">
            <button
              type="button"
              onClick={saveDraft}
              disabled={saving}
              className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save draft'}
            </button>
            <button
              type="button"
              onClick={loadSavedDraft}
              disabled={loading}
              className="h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
            >
              Load saved draft
            </button>
            <button
              type="button"
              onClick={publishProfile}
              disabled={publishing || !savedRevisionId}
              className="h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
            >
              {publishing ? 'Publishing…' : publishedPath ? 'Publish latest draft' : 'Publish portfolio'}
            </button>
            {publishedPath && (
              <a
                href={studio === 'readme' ? `/r/${encodeURIComponent(gh.login)}` : publishedPath}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-primary underline"
              >
                {studio === 'readme' ? 'Open published README ↗' : 'Open published portfolio ↗'}
              </a>
            )}
            {saveMessage && <p role="status" className="w-full text-sm text-muted-foreground">{saveMessage}</p>}
          </div>

          {/* Preview + export */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Live preview</h2>
                {studio === 'portfolio' && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {gh.login ? (
                      <a
                        href={`/p/${encodeURIComponent(gh.login)}?template=${encodeURIComponent(templateId)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline underline-offset-2"
                      >
                        Open shareable portfolio ↗
                      </a>
                    ) : null}
                  </p>
                )}
              </div>
              {studio === 'readme' && (
                <div className="flex gap-2">
                  <button
                    onClick={copy}
                    className="h-9 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface-muted"
                  >
                    {copied ? 'Copied!' : 'Copy Markdown'}
                  </button>
                  <button
                    onClick={download}
                    className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    Download README.md
                  </button>
                </div>
              )}
            </div>
            {studio === 'readme' ? (
              <pre className="max-h-[600px] overflow-auto rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed">
                {markdown}
              </pre>
            ) : (
              PortfolioComponent && (
                <div className="overflow-hidden rounded-xl border border-border">
                  <PortfolioComponent doc={doc} gh={gh} />
                </div>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}
