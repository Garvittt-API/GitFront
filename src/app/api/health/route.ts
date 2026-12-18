import { NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { logger } from '@/lib/logger';
import { APP_VERSION } from '@/lib/version';

/**
 * Health-check endpoint (operational, not product API).
 *
 * **Liveness vs readiness semantics (explicit):**
 * - The endpoint itself is always reachable and never throws — the process is
 *   alive as long as it can answer. This is the **liveness** signal.
 * - The HTTP status encodes **readiness**: `200` when the database probe is
 *   `up` (the instance can serve database-backed requests) and `503` when the
 *   database is `down` (the instance cannot serve database-backed requests and
 *   should be removed from traffic). This lets orchestrators route on status.
 * - The body's `status` field mirrors this: `ok` when ready, `degraded` when
 *   the process is alive but not ready.
 *
 * **Security:** when the probe fails, the raw database exception is logged
 * server-side but NEVER returned to the caller — only the component status is
 * exposed, so internal connection details (host, user) do not leak.
 *
 * Pool/query timeouts are configured on the shared pool (see `src/db/index.ts`),
 * so a blackholed database fails fast instead of hanging the probe.
 */
export async function GET() {
  const started = Date.now();

  let database: 'up' | 'down' = 'down';

  try {
    await db.execute(sql`SELECT 1`);
    database = 'up';
  } catch (error) {
    database = 'down';
    // Keep the detailed exception in server logs only.
    logger.warn('Health check: database probe failed', {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  const ready = database === 'up';
  const overall = ready ? 'ok' : 'degraded';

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
    },
    { status: ready ? 200 : 503 },
  );
}
