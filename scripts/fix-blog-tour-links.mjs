/**
 * Point blog / safari update links at the one kept copy of each tour package.
 * Usage: node scripts/fix-blog-tour-links.mjs [--dry-run]
 * Requires DATABASE_URL in .env.local (same as scripts/test-aiven-connection.mjs).
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = resolve(root, '.env.local');
const dryRun = process.argv.includes('--dry-run');

function parseEnvFile(path) {
  const text = readFileSync(path, 'utf8');
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

if (!existsSync(envFile)) {
  console.error('Missing .env.local — add DATABASE_URL from Vercel, then run again.');
  process.exit(1);
}

const databaseUrl = String(parseEnvFile(envFile).DATABASE_URL || '').trim();
if (!databaseUrl) {
  console.error('DATABASE_URL is empty in .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl.replace(/[?&]sslmode=require\b/, '').replace(/[?&]sslmode=verify-full\b/, ''),
  ssl: { rejectUnauthorized: false },
  max: 1,
});

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function isLowQuality(blob) {
  const text = String(blob || '').toLowerCase();
  if (
    /focus-across|focus-in|itineraries-focus|guided-time|prices-focus|how-much-is|nambia|prices focus|focus across|guided time|how much is/.test(
      text
    )
  ) {
    return true;
  }
  const gorilla = /\bgorilla/.test(text);
  const real = /uganda|rwanda|congo|bwindi|mgahinga|volcanoes|virunga/.test(text);
  if (gorilla && /kenya|mafia|amboseli/.test(text) && !real) return true;
  if (/chimp/.test(text) && /machame/.test(text)) return true;
  return false;
}

function tourDuplicateKey(tour) {
  const country = String(tour.country || tour.destination || '')
    .trim()
    .toLowerCase();
  const title = String(tour.title || tour.name || tour.slug || tour.seo_slug || '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\d+\s+day\b/, '')
    .trim();
  return `${country || 'unassigned'}::${title}`;
}

function keepRank(tour) {
  const blob = [tour.title, tour.slug, tour.seo_slug].join(' ');
  let rank = 0;
  if (!isLowQuality(blob)) rank += 8;
  if (tour.is_featured || tour.is_popular || tour.show_on_landing) rank += 4;
  if (tour.image_url) rank += 2;
  return rank;
}

function publicRecordSlug(tour) {
  const fromSlug = slugify(tour.slug || tour.seo_slug || '');
  if (fromSlug) return fromSlug;
  return slugify(tour.title || '') || String(tour.id || '');
}

function buildCanonicalMap(tours) {
  const visible = tours.filter((row) => {
    const status = String(row.status || 'published').toLowerCase();
    if (status && !['published', 'publish', 'active', 'live'].includes(status)) return false;
    const postType = String(row.post_type || row.type || '').toLowerCase();
    if (postType.includes('google')) return false;
    return true;
  });

  const groups = new Map();
  for (const tour of visible) {
    const key = tourDuplicateKey(tour);
    const list = groups.get(key);
    if (list) list.push(tour);
    else groups.set(key, [tour]);
  }

  const map = new Map();
  for (const list of groups.values()) {
    const ranked = list.slice().sort((a, b) => {
      const d = keepRank(b) - keepRank(a);
      if (d) return d;
      return String(a.created_date || a.created_at || '').localeCompare(String(b.created_date || b.created_at || ''));
    });
    const keeper = ranked[0];
    if (!keeper) continue;
    const canonical = slugify(publicRecordSlug(keeper));
    if (!canonical) continue;
    for (const tour of list) {
      for (const variant of [tour.slug, tour.seo_slug, publicRecordSlug(tour), tour.id]) {
        const needle = slugify(variant);
        if (needle && needle !== canonical) map.set(needle, canonical);
      }
    }
  }
  return map;
}

const TOUR_PATH_RE = /^\/tours\/([a-z0-9][a-z0-9-]*)$/i;

function canonicalHref(href, map, anchorText = '') {
  const raw = String(href || '').trim();
  const path = raw.split(/[?#]/)[0].replace(/\/+$/, '');
  const internal = path.startsWith('http')
    ? (() => {
        try {
          return new URL(path).pathname.replace(/\/+$/, '');
        } catch {
          return '';
        }
      })()
    : path;
  const match = TOUR_PATH_RE.exec(internal);
  if (!match?.[1]) return href;
  const slug = match[1].toLowerCase();
  const mapped = map.get(slug);
  if (mapped) return `/tours/${mapped}`;
  const label = anchorText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (label) {
    for (const [from, to] of map) {
      const words = from.replace(/-/g, ' ');
      if (label.includes(words) || words.includes(label.slice(0, 32))) return `/tours/${to}`;
    }
  }
  return `/tours/${slug}`;
}

function repairHtml(html, map) {
  if (!html || !/<a\s/i.test(html) || map.size === 0) return html;
  return html.replace(
    /<a\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>([\s\S]*?)<\/a>/gi,
    (full, before, quote, href, after, text) => {
      const next = canonicalHref(href, map, text);
      if (next === href) return full;
      return `<a${before}href=${quote}${next}${quote}${after}>${text}</a>`;
    }
  );
}

const HTML_KEYS = ['content', 'body', 'html', 'post_content', 'article', 'description', 'summary', 'excerpt', 'overview', 'about'];
const BLOCK_KEYS = ['post_blocks', 'content_blocks', 'blocks', 'park_blocks', 'page_blocks'];

function repairBlocks(value, map) {
  if (typeof value !== 'string' || !value.trim()) return value;
  try {
    const parsed = JSON.parse(value);
    const repaired = repairUnknown(parsed, map);
    return JSON.stringify(repaired);
  } catch {
    return repairHtml(value, map);
  }
}

function repairUnknown(value, map) {
  if (Array.isArray(value)) return value.map((item) => repairUnknown(item, map));
  if (value && typeof value === 'object') {
    const next = { ...value };
    for (const [key, field] of Object.entries(next)) {
      if (typeof field === 'string' && (key === 'description' || key === 'html' || key === 'content' || /href|body|text/i.test(key))) {
        next[key] = repairHtml(field, map);
      } else {
        next[key] = repairUnknown(field, map);
      }
    }
    return next;
  }
  if (typeof value === 'string' && /\/tours\//i.test(value)) return repairHtml(value, map);
  return value;
}

function repairRow(row, map) {
  const next = { ...row };
  let changed = false;
  for (const key of HTML_KEYS) {
    if (typeof next[key] !== 'string' || !next[key].trim()) continue;
    const repaired = repairHtml(next[key], map);
    if (repaired !== next[key]) {
      next[key] = repaired;
      changed = true;
    }
  }
  for (const key of BLOCK_KEYS) {
    if (next[key] == null || next[key] === '') continue;
    const repaired = repairBlocks(next[key], map);
    if (repaired !== next[key]) {
      next[key] = repaired;
      changed = true;
    }
  }
  return { row: next, changed };
}

try {
  const toursRes = await pool.query(
    `SELECT id, title, slug, seo_slug, country, destination, created_date, created_at,
            is_featured, is_popular, show_on_landing, image_url, status, post_type
     FROM tours`
  );
  const map = buildCanonicalMap(toursRes.rows);
  console.log(`Canonical tour slugs: ${map.size} duplicate aliases → keeper packages`);

  const postsRes = await pool.query(`SELECT * FROM safari_updates ORDER BY id ASC`);
  let touched = 0;
  const report = [];

  for (const post of postsRes.rows) {
    const { row, changed } = repairRow(post, map);
    if (!changed) continue;
    touched += 1;
    const label = String(post.slug || post.seo_slug || post.title || post.id);
    report.push(label);
    if (dryRun) continue;
    const sets = [];
    const values = [];
    let index = 1;
    for (const key of [...HTML_KEYS, ...BLOCK_KEYS]) {
      if (row[key] !== post[key]) {
        sets.push(`"${key}" = $${index}`);
        values.push(row[key]);
        index += 1;
      }
    }
    if (!sets.length) continue;
    values.push(post.id);
    await pool.query(`UPDATE safari_updates SET ${sets.join(', ')} WHERE id = $${index}`, values);
  }

  console.log(dryRun ? `[dry-run] Would update ${touched} blog posts.` : `Updated ${touched} blog posts.`);
  if (report.length) {
    console.log(report.slice(0, 40).join('\n'));
    if (report.length > 40) console.log(`…and ${report.length - 40} more`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}