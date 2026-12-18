import { describe, expect, it } from 'vitest';
import { parseEnvInput, envSchema } from './env';

const STRONG_SECRET = 'a-strong-secret-value-with-more-than-32-characters';

const validSource: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/gitfront',
  AUTH_SECRET: STRONG_SECRET,
  AUTH_GITHUB_ID: 'github-client-id',
  AUTH_GITHUB_SECRET: 'github-client-secret',
  APP_URL: 'http://localhost:3000',
  LOG_LEVEL: 'info',
};

describe('environment validation', () => {
  it('parses a valid environment', () => {
    const env = parseEnvInput(validSource);
    expect(env.DATABASE_URL).toBe(validSource.DATABASE_URL);
    expect(env.AUTH_SECRET).toBe(STRONG_SECRET);
    expect(env.LOG_LEVEL).toBe('info');
  });

  it('applies defaults for optional/omitted fields', () => {
    const env = parseEnvInput({
      DATABASE_URL: validSource.DATABASE_URL,
      AUTH_SECRET: STRONG_SECRET,
    });
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.AUTH_GITHUB_ID).toBeUndefined();
  });

  it('throws when DATABASE_URL is missing', () => {
    const source = { ...validSource };
    delete source.DATABASE_URL;
    expect(() => parseEnvInput(source)).toThrow(/DATABASE_URL/);
  });

  it('throws when AUTH_SECRET is missing', () => {
    const source = { ...validSource };
    delete source.AUTH_SECRET;
    expect(() => parseEnvInput(source)).toThrow(/AUTH_SECRET/);
  });

  it('requires the GitHub OAuth client ID and secret as a pair', () => {
    expect(() => parseEnvInput({ ...validSource, AUTH_GITHUB_SECRET: undefined })).toThrow(/AUTH_GITHUB_SECRET/);
    expect(() => parseEnvInput({ ...validSource, AUTH_GITHUB_ID: undefined })).toThrow(/AUTH_GITHUB_ID/);
  });

  it('requires GitHub OAuth credentials in production', () => {
    const source = { ...validSource, NODE_ENV: 'production' as const };
    expect(() => parseEnvInput({ ...source, AUTH_GITHUB_ID: undefined, AUTH_GITHUB_SECRET: undefined }))
      .toThrow(/GitHub OAuth credentials/);
  });

  it('rejects an invalid APP_URL', () => {
    const source = { ...validSource, APP_URL: 'not-a-url' };
    expect(() => parseEnvInput(source)).toThrow();
    // sanity: the schema rejects it too
    expect(envSchema.safeParse(source).success).toBe(false);
  });

  // --- AUTH_SECRET strength (Sourcery: guessable secrets pass startup) ---

  it('rejects an AUTH_SECRET shorter than the minimum length', () => {
    const source = { ...validSource, AUTH_SECRET: 'short' };
    expect(() => parseEnvInput(source)).toThrow(/AUTH_SECRET/);
    expect(envSchema.safeParse(source).success).toBe(false);
  });

  it('rejects a predictable AUTH_SECRET', () => {
    const source = { ...validSource, AUTH_SECRET: 'changeme' };
    expect(() => parseEnvInput(source)).toThrow(/AUTH_SECRET/);
    expect(envSchema.safeParse(source).success).toBe(false);
  });

  it('accepts a sufficiently long, non-predictable AUTH_SECRET', () => {
    expect(() => parseEnvInput(validSource)).not.toThrow();
  });
});
