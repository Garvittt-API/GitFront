import { defineConfig } from 'drizzle-kit';

/**
 * Drizzle ORM configuration.
 *
 * PostgreSQL via `DATABASE_URL`. Migrations are emitted to `drizzle/`. The
 * schema is the single source of truth (src/db/schema), so `drizzle-kit
 * generate` derives the SQL from it.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  strict: true,
  verbose: true,
});
