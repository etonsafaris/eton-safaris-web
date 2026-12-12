import type { PoolClient } from '@/lib/supabase/pool';
import { withPgClient } from '@/lib/supabase/pool';

const ADMIN_STATEMENT_TIMEOUT_MS = Math.max(
  4000,
  Number(process.env.ADMIN_PG_STATEMENT_TIMEOUT_MS) || (process.env.VERCEL ? 12000 : 16000)
);

/**
 * Run admin API database work on a pooled client that is always released in `withPgClient` finally.
 * Prefer this over raw `pool.connect()` in `app/api/admin/*` routes.
 */
export async function withAdminPgRoute<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withPgClient(async (client) => {
    await client.query('BEGIN');
    try {
      await client.query(`SET LOCAL statement_timeout = '${ADMIN_STATEMENT_TIMEOUT_MS}'`);
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        /* timed-out statement may have ended the transaction */
      }
      throw error;
    }
  });
}
