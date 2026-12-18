'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createEmptyProfileDocument, ProfileDocumentSchema, type ProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';
import { README_TEMPLATES, renderReadme } from '@/modules/readme/templates';
import { PORTFOLIO_TEMPLATES } from '@/modules/portfolio/templates';
import { buildPortfolioZip } from '@/modules/portfolio/export-html';
import { CARD_THEMES, type CardThemeId, type CardType } from '@/modules/cards/svg';
import { MarkdownPreview } from '@/components/markdown-preview';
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
  const [previewMode, setPreviewMode] = useState<'rendered' | 'raw'>('rendered');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [widgetType, setWidgetType] = useState<CardType>('stats');
  const [widgetTheme, setWidgetTheme] = useState<CardThemeId>('dracula');
  const [appendedWidgets, setAppendedWidgets] = useState<string[]>([]);
  const [widgetCopied, setWidgetCopied] = useState(false);
  const [showGitHubGuide, setShowGitHubGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<'templates' | 'customize' | 'widgets'>('templates');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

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
    const base = renderReadme(templateId, doc, gh);
    if (appendedWidgets.length === 0) return base;
    return `${base}\n\n## Live GitFront Widgets\n\n${appendedWidgets.join('\n\n')}`;
  }, [studio, templateId, doc, gh, appendedWidgets]);

  const filteredTemplates = useMemo(() => {
    const query = templateSearch.trim().toLowerCase();
    return templates.filter((t) => {
      if (tierFilter !== 'all' && t.tier !== tierFilter) return false;
      if (studio === 'readme' && categoryFilter !== 'all' && 'category' in t && t.category !== categoryFilter) {
        return false;
      }
      if (query) {
        const hay = `${t.name} ${t.tagline}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [templates, tierFilter, categoryFilter, templateSearch, studio]);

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

  const applyGitHubProfile = useCallback((data: GitHubProfileData) => {
    setGh(data);
    setProjects(projectsFromGitHub(data));
    setBaseDocument(null);
    setSavedRevisionId(null);
    setPublishedPath(null);
    setAppendedWidgets([]);
    setDisplayName(data.name ?? '');
    setHeadline(data.bio ?? '');
    setBio(data.bio ?? '');
    setSkills(data.topLanguages.map((l) => l.language).join(', '));
  }, []);

  useEffect(() => {
    const name = initialUsername.trim();
    if (!name) return;
    let active = true;
    fetch(`/api/github/${encodeURIComponent(name)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? 'Could not load profile');
          setGh(null);
          return;
        }
        setError(null);
        applyGitHubProfile(data as GitHubProfileData);
      })
      .catch(() => {
        if (active) setError('Network error. Check your connection and try again.');
      });
    return () => {
      active = false;
    };
  }, [initialUsername, applyGitHubProfile]);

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
      applyGitHubProfile(data as GitHubProfileData);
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
      setSaveMessage(studio === 'readme' ? 'Your README is live.' : 'Your portfolio is live.');
    } catch {
      setSaveMessage('Could not reach GitFront. Check your connection and try again.');
    } finally {
      setPublishing(false);
    }
  }

  function downloadPortfolioZip() {
    if (!doc || !gh) return;
    const bytes = buildPortfolioZip(templateId, doc, gh);
    const copyBytes = new Uint8Array(bytes.byteLength);
    copyBytes.set(bytes);
    const blob = new Blob([copyBytes.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${gh.login || 'gitfront'}-portfolio.zip`;
    a.click();
    URL.revokeObjectURL(url);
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

      {loading && !gh && (
        <div className="grid gap-6 lg:grid-cols-12" aria-busy="true" aria-label="Loading profile preview">
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div className="h-14 animate-pulse rounded-2xl bg-surface-muted" />
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 animate-pulse rounded-2xl bg-surface-muted" />
              ))}
            </div>
          </div>
          <div className="h-96 animate-pulse rounded-3xl bg-surface-muted lg:col-span-7" />
        </div>
      )}

      {gh && doc && (
        <>
          {/* Profile summary + Studio section tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <div className="flex items-center gap-4">
              <Image src={gh.avatarUrl} alt={gh.login} width={56} height={56} unoptimized className="h-14 w-14 rounded-full border border-border" />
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
            <div className="inline-flex rounded-full border border-border bg-surface-muted p-1 text-xs font-semibold">
              {(['templates', 'customize', ...(studio === 'readme' ? ['widgets'] : [])] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab as 'templates' | 'customize' | 'widgets')}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 capitalize transition-all',
                    activeTab === tab ? 'bg-surface text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab === 'templates' ? 'Templates' : tab === 'customize' ? 'Profile & Projects' : 'Live Widgets'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-12">
            {/* Left column — Templates / Customize / Widgets */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {activeTab === 'customize' && (
                <div className="grid gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs">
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
              )}

              {/* Template gallery */}
              {activeTab === 'templates' && (
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">
                      Templates <span className="text-xs font-normal text-muted-foreground">· {filteredTemplates.length} of {templates.length}</span>
                    </h2>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'free', 'pro'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setTierFilter(tier)}
                          className={cn(
                            'h-8 rounded-full border px-3 text-xs font-medium capitalize transition-colors',
                            tierFilter === tier
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-surface hover:bg-surface-muted',
                          )}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="search"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Search templates…"
                    aria-label="Search templates"
                    className="mb-3 h-9 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
            {studio === 'readme' && (
              <div className="mb-4 flex flex-wrap gap-2">
                {(['all', 'minimal', 'visual', 'terminal', 'technical', 'creative'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium capitalize',
                      categoryFilter === cat
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-surface hover:bg-surface-muted',
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
            <div className="grid max-h-[540px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredTemplates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplateId(t.id)}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5',
                    templateId === t.id
                      ? 'border-primary bg-primary/5 shadow-xs'
                      : 'border-border bg-surface hover:border-primary/50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{t.name}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-medium',
                        t.tier === 'free'
                          ? 'bg-success/15 text-success'
                          : 'bg-warning/15 text-warning',
                      )}
                    >
                      {t.tier === 'free' ? 'Free' : 'Pro'}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.tagline}</p>
                  {'saves' in t && (
                    <p className="mt-2 text-[11px] text-muted-foreground">{t.saves} saves</p>
                  )}
                </button>
              ))}
            </div>
          </div>
              )}

          {studio === 'readme' && activeTab === 'widgets' && (
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Live GitFront Widgets</h2>
                  <p className="text-xs text-muted-foreground">
                    Self-hosted SVG stat cards, language bars, dev cards, and activity matrices you can embed in any README.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={widgetType}
                    onChange={(e) => setWidgetType(e.target.value as CardType)}
                    aria-label="Widget type"
                    className="h-9 rounded-md border border-border bg-background px-2.5 text-sm"
                  >
                    <option value="stats">GitHub Stats Card</option>
                    <option value="languages">Top Languages Card</option>
                    <option value="devcard">Developer Identity Card</option>
                    <option value="game">Activity Matrix</option>
                  </select>
                  <select
                    value={widgetTheme}
                    onChange={(e) => setWidgetTheme(e.target.value as CardThemeId)}
                    aria-label="Widget theme"
                    className="h-9 rounded-md border border-border bg-background px-2.5 text-sm"
                  >
                    {Object.values(CARD_THEMES).map((theme) => (
                      <option key={theme.id} value={theme.id}>{theme.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/card/${encodeURIComponent(gh.login)}?type=${widgetType}&theme=${widgetTheme}`}
                  alt={`${gh.login} ${widgetType} widget`}
                  className="max-w-full rounded-xl border border-border"
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const origin = typeof window !== 'undefined' ? window.location.origin : '';
                      const snippet = `![GitFront ${widgetType}](${origin}/api/card/${encodeURIComponent(gh.login)}?type=${widgetType}&theme=${widgetTheme})`;
                      setAppendedWidgets((prev) => (prev.includes(snippet) ? prev : [...prev, snippet]));
                    }}
                    className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    Insert into README
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const origin = typeof window !== 'undefined' ? window.location.origin : '';
                      const snippet = `![GitFront ${widgetType}](${origin}/api/card/${encodeURIComponent(gh.login)}?type=${widgetType}&theme=${widgetTheme})`;
                      await navigator.clipboard.writeText(snippet).catch(() => {});
                      setWidgetCopied(true);
                      setTimeout(() => setWidgetCopied(false), 2000);
                    }}
                    className="h-9 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface-muted"
                  >
                    {widgetCopied ? 'Snippet copied!' : 'Copy Markdown snippet'}
                  </button>
                  {appendedWidgets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAppendedWidgets([])}
                      className="text-left text-xs text-muted-foreground underline"
                    >
                      Clear inserted widgets ({appendedWidgets.length})
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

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
              {publishing
                ? 'Publishing…'
                : publishedPath
                  ? 'Publish latest draft'
                  : studio === 'readme'
                    ? 'Publish README'
                    : 'Publish portfolio'}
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
          </div>

          {/* Right column — macOS-style Live Preview + Export */}
          <div className="flex flex-col gap-3 lg:sticky lg:top-20 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold">Live preview</h2>
                {studio === 'portfolio' && gh.login && (
                  <a
                    href={`/p/${encodeURIComponent(gh.login)}?template=${encodeURIComponent(templateId)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary underline underline-offset-2"
                  >
                    Open shareable portfolio ↗
                  </a>
                )}
              </div>
              {studio === 'readme' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full border border-border bg-surface p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('rendered')}
                      className={cn(
                        'rounded-full px-3 py-1 font-medium transition-colors',
                        previewMode === 'rendered' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                      )}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('raw')}
                      className={cn(
                        'rounded-full px-3 py-1 font-medium transition-colors',
                        previewMode === 'raw' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                      )}
                    >
                      Code
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGitHubGuide((v) => !v)}
                    className="h-9 rounded-full border border-border px-3 text-xs font-medium hover:bg-surface-muted"
                  >
                    Add to GitHub
                  </button>
                  <button
                    type="button"
                    onClick={copy}
                    className="h-9 rounded-full border border-border px-3.5 text-xs font-medium hover:bg-surface-muted"
                  >
                    {copied ? 'Copied!' : 'Copy README'}
                  </button>
                  <button
                    type="button"
                    onClick={download}
                    className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Download README.md
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full border border-border bg-surface p-0.5 text-xs">
                    {(['desktop', 'tablet', 'mobile'] as const).map((vp) => (
                      <button
                        key={vp}
                        type="button"
                        onClick={() => setViewport(vp)}
                        className={cn(
                          'rounded-full px-3 py-1 font-medium capitalize transition-colors',
                          viewport === vp ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {vp}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={downloadPortfolioZip}
                    className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Download Portfolio (.zip)
                  </button>
                </div>
              )}
            </div>
            {studio === 'readme' && showGitHubGuide && (
              <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4 text-sm">
                <p className="font-semibold">Add this README to your GitHub profile in 3 steps:</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
                  <li>
                    Create a public repository named <code>{gh.login}/{gh.login}</code>{' '}
                    <a
                      href={`https://github.com/new?name=${encodeURIComponent(gh.login)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-primary underline"
                    >
                      Open GitHub New Repo ↗
                    </a>
                  </li>
                  <li>Click <strong>Copy README</strong> or <strong>Download README.md</strong> above.</li>
                  <li>Paste into <code>README.md</code> in that repository and commit to <code>main</code>.</li>
                </ol>
              </div>
            )}
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="flex items-center justify-between border-b border-border bg-surface-muted px-4 py-2.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="font-mono">
                  {studio === 'readme' ? `${gh.login} / README.md` : `gitfront / p / ${gh.login}`}
                </span>
                <span className="text-[11px]">{templateId}</span>
              </div>
              {studio === 'readme' ? (
                previewMode === 'rendered' ? (
                  <div className="max-h-[680px] overflow-y-auto">
                    <MarkdownPreview markdown={markdown} />
                  </div>
                ) : (
                  <pre className="max-h-[680px] overflow-auto p-5 font-mono text-xs leading-relaxed">
                    {markdown}
                  </pre>
                )
              ) : (
                PortfolioComponent && (
                  <div className="flex justify-center bg-surface-muted/50 p-3">
                    <div
                      className={cn(
                        'w-full overflow-hidden rounded-xl border border-border bg-background transition-all duration-300',
                        viewport === 'tablet' ? 'max-w-2xl' : viewport === 'mobile' ? 'max-w-sm' : 'max-w-full',
                      )}
                    >
                      <PortfolioComponent doc={doc} gh={gh} />
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
