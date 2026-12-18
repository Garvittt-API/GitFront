/**
 * Environment validation.
 *
 * Env is parsed and validated ONCE at process start (via {@link env}) using Zod.
 * Consumers should read from {@link env} rather than `process.env` directly so
 * that every access is typed and validated at the boundary.
 *
 * Database + Auth secrets are required at runtime. In unit/component tests that
 * never touch the DB or auth, call {@link ensureEnvForTests} or set the required
 * placeholders in a test setup; `NEXT_PUBLIC_*` values are always optional.
 */
import { z } from 'zod';

/** Minimum acceptable AUTH_SECRET length (Auth.js recommends a strong secret). */
const AUTH_SECRET_MIN_LENGTH = 32;

/** Values that are too predictable to protect auth state. */
const PREDICTABLE_SECRETS = new Set([
  'changeme',
  'secret',
  'password',
  'test',
  'dev',
  'development',
  'authjs',
  'nextauth',
]);

/**
 * AUTH_SECRET must be a sufficiently long, non-predictable value. Auth.js uses
 * this secret to sign auth state; a short or guessable secret lets an attacker
 * forge protected auth artifacts.
 */
const AuthSecretSchema = z
  .string()
  .min(AUTH_SECRET_MIN_LENGTH, {
    error: `AUTH_SECRET must be at least ${AUTH_SECRET_MIN_LENGTH} characters`,
  })
  .refine(
    (value) => !PREDICTABLE_SECRETS.has(value.toLowerCase()),
    { error: 'AUTH_SECRET must not be a predictable value' },
  );

/** Shape of the validated environment. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // Database
  DATABASE_URL: z.string().min(1),

  // Auth.js
  AUTH_SECRET: AuthSecretSchema,
  AUTH_GITHUB_ID: z.string().min(1).optional(),
  AUTH_GITHUB_SECRET: z.string().min(1).optional(),
  AUTH_TRUSTED_ORIGINS: z.string().optional(),

  // App
  APP_URL: z.string().url().optional(),

  // Logging
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
}).superRefine((values, context) => {
  const hasGitHubId = Boolean(values.AUTH_GITHUB_ID);
  const hasGitHubSecret = Boolean(values.AUTH_GITHUB_SECRET);
  if (hasGitHubId !== hasGitHubSecret) {
    context.addIssue({
      code: 'custom',
      path: [hasGitHubId ? 'AUTH_GITHUB_SECRET' : 'AUTH_GITHUB_ID'],
      message: 'Set both GitHub OAuth credentials together.',
    });
  }
  if (values.NODE_ENV === 'production' && (!hasGitHubId || !hasGitHubSecret)) {
    context.addIssue({
      code: 'custom',
      path: ['AUTH_GITHUB_ID'],
      message: 'GitHub OAuth credentials are required in production.',
    });
  }
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

function parseEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Invalid environment configuration:\n${detail}\n\n` +
        `Copy .env.example to .env.local and set the required values.`,
    );
  }
  return parsed.data;
}

/** Returns the validated, cached environment. */
export function getEnv(): Env {
  if (!cached) cached = parseEnv();
  return cached;
}

/** Parses env without caching (useful in tests). */
export function parseEnvInput(source: Record<string, string | undefined> = process.env): Env {
  return parseEnv(source);
}

/**
 * Sets a minimal valid environment for unit/component tests that do not touch
 * the database or auth. Call from a Vitest setup file if needed.
 */
export function ensureEnvForTests(
  overrides: Record<string, string | undefined> = {},
): void {
  const base: Record<string, string | undefined> = {
    NODE_ENV: 'test',
    DATABASE_URL: overrides.DATABASE_URL ?? 'postgresql://test:test@localhost:5432/gitfront_test',
    // The test secret is long enough to satisfy the AUTH_SECRET policy.
    AUTH_SECRET: overrides.AUTH_SECRET ?? 'test-secret-value-for-unit-tests-0123456789',
    APP_URL: overrides.APP_URL ?? 'http://localhost:3000',
    LOG_LEVEL: overrides.LOG_LEVEL ?? 'error',
  };
  const merged = { ...base, ...overrides };
  cached = parseEnv(merged);
}

/** Convenience accessor used across the app. */
export const env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return getEnv()[prop as keyof Env];
  },
});
