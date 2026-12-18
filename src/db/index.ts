/**
 * Database connection.
 *
 * A single PostgreSQL Drizzle client is exported for use across the app
 * (including the Auth.js Drizzle adapter, which requires the real client —
 * not a lazy wrapper). Creating the client builds a connection pool but does
 * NOT open a connection until the first query runs, so importing this module
 * is safe in any environment.
 *
 * Security hardening (Sourcery review):
 * - `logger: false` — Drizzle's default logger writes query parameters (which
 *   can include credentials) to stdout. Disabled so credentials never reach
 *   application logs.
 * - Bounded pool/query timeouts — `connectionTimeoutMillis` bounds how long a
 *   call waits for a connection, and `statement_timeout` bounds query runtime,
 *   so a blackholed database fails fast instead of hanging the health probe.
 *
 * The URL is read from `process.env` directly (not the validated `env` Proxy)
 * so that module import never throws during `next build` route collection when
 * the environment is not yet configured. The validated `env` is consumed by
 * code paths that need fail-fast configuration checks at runtime; a missing
 * `DATABASE_URL` surfaces as a query-time error (caught by the health probe
 * and surfaced as a safe API error), never as a build failure.
 */
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

/** Connection acquisition timeout (ms). */
const CONNECTION_TIMEOUT_MS = 5_000;
/** Query execution timeout (ms), applied per connection. */
const STATEMENT_TIMEOUT_MS = 5_000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  // statement_timeout bounds any single query so a slow/blackholed database
  // cannot hang a request indefinitely.
  options: `-c statement_timeout=${STATEMENT_TIMEOUT_MS}`,
  // Do not keep idle connections alive beyond a short window.
  idleTimeoutMillis: 30_000,
  max: 10,
});

/** The shared Drizzle PostgreSQL client (parameter logging disabled). */
export const db = drizzle(pool, {
  schema,
  logger: false,
});

export { schema };
export * from './schema';
