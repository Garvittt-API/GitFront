'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { GitHubProfileData } from '@/modules/github/types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTIONS = [
  'Write a headline for my README',
  'Improve my bio section',
  'Suggest skills to highlight',
  'Draft a projects section',
];

export default function ReadmeAgentPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hi! I\'m the GitFront README Agent. Load your GitHub username below or ask me to write headlines, bios, project descriptions, and more. I never invent achievements; I only work with what you give me.',
    },
  ]);
  const [input, setInput] = useState('');
  const [username, setUsername] = useState('');
  const [profile, setProfile] = useState<GitHubProfileData | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  async function loadContext(e: React.FormEvent) {
    e.preventDefault();
    const target = username.trim();
    if (!target) return;
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const res = await fetch(`/api/github/${encodeURIComponent(target)}`);
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error ?? 'Could not load GitHub profile.');
        setProfile(null);
        return;
      }
      setProfile(data as GitHubProfileData);
    } catch {
      setProfileError('Network error loading GitHub profile.');
    } finally {
      setLoadingProfile(false);
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const contextPrefix = profile
      ? `[GitHub Context: @${profile.login}, ${profile.name ?? profile.login}, bio: "${profile.bio ?? 'none'}", ${profile.publicRepos} repos, ${profile.totalStars} stars, top languages: ${profile.topLanguages.map((l) => l.language).join(', ')}, top repos: ${profile.topRepos.slice(0, 4).map((r) => `${r.name} (${r.description ?? 'no desc'})`).join('; ')}]\n\n`
      : '';
    const userMessage: Message = { role: 'user', content };
    const apiMessages = [...messages, { role: 'user' as const, content: `${contextPrefix}${content}` }].slice(-20);
    setMessages((m) => [...m, userMessage]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: data.reply ?? data.error ?? 'Sorry, I could not respond. Try again.' },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: 'Network error. Check your connection and try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Live README Agent</h1>
          <p className="mt-2 text-muted-foreground">
            Ask, it writes. AI help for your README — grounded in your real GitHub profile.
          </p>
        </div>
        <Link
          href={profile ? `/readme-builder?username=${encodeURIComponent(profile.login)}` : '/readme-builder'}
          className="text-sm font-medium text-primary hover:underline"
        >
          Open README Studio →
        </Link>
      </div>

      <form onSubmit={loadContext} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Optional: load GitHub username for context"
          aria-label="GitHub username context"
          className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={loadingProfile}
          className="h-10 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
        >
          {loadingProfile ? 'Loading…' : 'Load profile'}
        </button>
      </form>
      {profileError && <p className="text-sm text-danger">{profileError}</p>}
      {profile && (
        <p className="text-xs text-muted-foreground">
          Using context for <strong>@{profile.login}</strong> ({profile.publicRepos} repos · {profile.totalStars} stars ·{' '}
          {profile.topLanguages.slice(0, 3).map((l) => l.language).join(', ')}).
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => send(s)}
            className="rounded-full border border-border px-3 py-1.5 text-sm hover:bg-surface-muted"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex min-h-[300px] flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap ${
              m.role === 'user'
                ? 'self-end bg-primary text-primary-foreground'
                : 'self-start bg-surface-muted'
            }`}
          >
            <p>{m.content}</p>
            {m.role === 'assistant' && i > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(m.content).catch(() => {});
                  setCopiedIndex(i);
                  setTimeout(() => setCopiedIndex(null), 2000);
                }}
                className="mt-2 text-xs font-medium text-primary underline"
              >
                {copiedIndex === i ? 'Copied!' : 'Copy'}
              </button>
            )}
          </div>
        ))}
        {loading && <p className="text-sm text-muted-foreground">Thinking…</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the agent…"
          className="h-11 flex-1 rounded-md border border-border bg-surface px-4 outline-none focus:border-primary"
          aria-label="Message the README agent"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-11 rounded-md bg-primary px-5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
