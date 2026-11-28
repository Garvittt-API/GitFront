import { NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { logger } from '@/lib/logger';
import { APP_VERSION } from '@/lib/version';

/**
 * Health-check endpoint (operational, not product API).
 *
 * Reports application liveness and an optional database connectivity probe.
 * The endpoint is always reachable and never throws — a database outage yields
 * a `degraded` status rather than a 5xx, so orchestrators can distinguish
 * "app is up, db is down" from "app is down".
 */
export async function GET() {
  const started = Date.now();

  let database: 'up' | 'down' = 'down';
  let databaseError: string | undefined;

  try {
    await db.execute(sql`SELECT 1`);
    database = 'up';
  } catch (error) {
    database = 'down';
    databaseError = error instanceof Error ? error.message : String(error);
    logger.warn('Health check: database probe failed', { error: databaseError });
  }

  const overall = database === 'up' ? 'ok' : 'degraded';

  return NextResponse.json(
    {
      status: overall,
      version: APP_VERSION,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      latencyMs: Date.now() - started,
      components: {
        database,
      },
      ...(databaseError ? { databaseError } : {}),
    },
    { status: database === 'up' ? 200 : 200 },
  );
}
