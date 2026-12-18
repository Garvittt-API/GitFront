'use client';

import { useState } from 'react';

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
        'Hi! I\'m the GitFront README Agent. Ask me to write or improve parts of your README — headlines, bios, project descriptions, and more. I never invent achievements; I only work with what you give me.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    setMessages((m) => [...m, { role: 'user', content }]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, { role: 'user', content }] }),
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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Live README Agent</h1>
        <p className="mt-2 text-muted-foreground">
          Ask, it writes. AI help for your README — with human oversight, always.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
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
            className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
              m.role === 'user'
                ? 'self-end bg-primary text-primary-foreground'
                : 'self-start bg-surface-muted'
            }`}
          >
            {m.content}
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
