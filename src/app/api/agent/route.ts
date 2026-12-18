import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { billingAccounts } from '@/db/schema/billing';
import { logger } from '@/lib/logger';

/**
 * POST /api/agent — Live README Agent.
 *
 * Proxies to an LLM provider when `LLM_API_KEY` is configured. Without a key,
 * returns a helpful fallback so the UI never breaks. The agent is constrained
 * by system prompt: it helps write README copy but never invents achievements.
 */

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const BodySchema = z.object({
  messages: z.array(MessageSchema.extend({ content: z.string().min(1).max(2000) })).min(1).max(20),
});

const USER_RATE_WINDOW_MS = 60_000;
const USER_RATE_LIMIT = 10;
const requestsByUser = new Map<string, number[]>();

function allowedByRateLimit(userId: string, now = Date.now()): boolean {
  const recent = (requestsByUser.get(userId) ?? []).filter((at) => now - at < USER_RATE_WINDOW_MS);
  if (recent.length >= USER_RATE_LIMIT) {
    requestsByUser.set(userId, recent);
    return false;
  }
  recent.push(now);
  requestsByUser.set(userId, recent);
  return true;
}

const SYSTEM_PROMPT = `You are the GitFront README Agent. You help developers write and improve GitHub profile READMEs: headlines, bios, project descriptions, skills sections, and structure.

Rules:
- Never invent achievements, employers, metrics, or projects the user did not provide.
- Keep answers concise and immediately usable as README copy.
- If the user asks for something you cannot verify, ask for the missing detail instead of guessing.
- Output plain text, no markdown code fences unless the user asks for a full README draft.`;

const FALLBACK =
  'The AI agent is not configured yet (set LLM_API_KEY on the server to enable it). ' +
  'In the meantime, try the README Studio: enter your GitHub username and pick a template — ' +
  'it renders your real stats instantly. You can also ask me to draft a headline or bio ' +
  'once the agent is enabled.';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ reply: FALLBACK, configured: false });
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Sign in to use the README Agent.' }, { status: 401 });
  try {
    const [billing] = await db.select({ plan: billingAccounts.plan, status: billingAccounts.subscriptionStatus, periodEnd: billingAccounts.currentPeriodEnd })
      .from(billingAccounts).where(eq(billingAccounts.userId, userId)).limit(1);
    const entitled = billing?.plan === 'pro' &&
      (billing.status === 'active' || billing.status === 'past_due') &&
      (!billing.periodEnd || billing.periodEnd > new Date());
    if (!entitled) return NextResponse.json({ error: 'The README Agent is a Pro feature. View plans to continue.', upgradeUrl: '/pricing' }, { status: 402 });
  } catch (error) {
    logger.error('Could not verify README Agent entitlement', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Billing entitlements are temporarily unavailable.' }, { status: 503 });
  }
  if (!allowedByRateLimit(userId)) {
    return NextResponse.json({ error: 'Rate limit reached. Try again in a minute.' }, { status: 429 });
  }

  const configuredBaseUrl = process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1';
  let baseUrl: string;
  try {
    const parsedBaseUrl = new URL(configuredBaseUrl);
    if (parsedBaseUrl.protocol !== 'https:' || parsedBaseUrl.username || parsedBaseUrl.password) {
      throw new Error('LLM_BASE_URL must be an HTTPS URL without embedded credentials.');
    }
    baseUrl = parsedBaseUrl.toString().replace(/\/$/, '');
  } catch (error) {
    logger.error('Invalid LLM_BASE_URL configuration', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ reply: FALLBACK, configured: false });
  }
  const model = process.env.LLM_MODEL ?? 'gpt-4o-mini';

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...parsed.data.messages,
        ],
        max_tokens: 800,
      }),
    });
    if (!res.ok) {
      logger.warn('LLM provider error', { status: res.status });
      return NextResponse.json({ reply: FALLBACK, configured: false });
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ reply: FALLBACK, configured: false });
    }
    return NextResponse.json({ reply, configured: true });
  } catch (error) {
    logger.warn('LLM provider unreachable', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ reply: FALLBACK, configured: false });
  }
}
