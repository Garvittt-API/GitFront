/**
 * Database connection.
 *
 * A single PostgreSQL Drizzle client is exported for use across the app
 * (including the Auth.js Drizzle adapter, which requires the real client — not
 * a lazy wrapper). Creating the client builds a connection pool but does NOT
 * open a connection until the first query runs, so importing this module is
 * safe in any environment.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';
import { env } from '../env';

/** The shared Drizzle PostgreSQL client. */
export const db = drizzle(env.DATABASE_URL, { schema, logger: true });

export { schema };
export * from './schema';
