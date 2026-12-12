import { repairTourLinksInSafariUpdate } from '@/lib/blog-tour-link-repair';
import { fetchTourSlugCanonicalMap } from '@/lib/data-server';
import type { RecordRow } from '@/lib/types';

const HTML_KEYS = [
  'content',
  'body',
  'html',
  'post_content',
  'article',
  'description',
  'summary',
  'excerpt',
  'overview',
  'about',
] as const;

const BLOCK_KEYS = ['post_blocks', 'content_blocks', 'blocks', 'park_blocks', 'page_blocks'] as const;

type PgClient = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: RecordRow[] }>;
};

/** Saves repaired tour hyperlinks on safari update rows (blog posts). */
export async function persistSafariBlogTourLinkRepairs(client: PgClient): Promise<number> {
  const map = await fetchTourSlugCanonicalMap();
  if (map.size === 0) return 0;

  const res = await client.query('SELECT * FROM safari_updates ORDER BY id ASC');
  let updated = 0;

  for (const post of res.rows) {
    const { record, changed } = repairTourLinksInSafariUpdate(post, map);
    if (!changed) continue;

    const sets: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    for (const key of [...HTML_KEYS, ...BLOCK_KEYS]) {
      if (record[key] !== post[key]) {
        sets.push(`"${key}" = $${index}`);
        values.push(record[key] ?? null);
        index += 1;
      }
    }
    if (!sets.length) continue;
    values.push(post.id);
    await client.query(`UPDATE safari_updates SET ${sets.join(', ')} WHERE id = $${index}`, values);
    updated += 1;
  }

  return updated;
}