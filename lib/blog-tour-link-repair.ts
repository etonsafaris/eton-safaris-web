import { decodeHtmlEntities } from '@/lib/sanitize-html';
import type { RecordRow } from '@/lib/types';

const TOUR_PATH_RE = /^\/tours\/([a-z0-9][a-z0-9-]*)$/i;

function normalizeTourPath(href: string): { full: string; slug: string } | null {
  const decoded = decodeHtmlEntities(String(href || '').trim());
  const withoutQuery = decoded.split(/[?#]/)[0]?.replace(/\/+$/, '') || '';
  const path = withoutQuery.startsWith('http')
    ? (() => {
        try {
          const url = new URL(withoutQuery);
          return `${url.pathname}`.replace(/\/+$/, '');
        } catch {
          return '';
        }
      })()
    : withoutQuery.startsWith('/')
      ? withoutQuery
      : '';
  const match = TOUR_PATH_RE.exec(path);
  if (!match?.[1]) return null;
  const slug = match[1].toLowerCase();
  return { full: `/tours/${slug}`, slug };
}

export function canonicalTourHref(
  href: string,
  canonicalBySlug: Map<string, string>,
  options?: { anchorText?: string }
): string {
  const parsed = normalizeTourPath(href);
  if (!parsed) return href;
  const mapped = canonicalBySlug.get(parsed.slug);
  if (mapped) return `/tours/${mapped}`;
  if (options?.anchorText) {
    const label = options.anchorText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    if (label) {
      for (const [from, to] of canonicalBySlug) {
        if (label.includes(from.replace(/-/g, ' ')) || from.replace(/-/g, ' ').includes(label.slice(0, 32))) {
          return `/tours/${to}`;
        }
      }
    }
  }
  return parsed.full;
}

export function repairTourLinksInHtml(html: string, canonicalBySlug: Map<string, string>): string {
  if (!html || !/<a\s/i.test(html) || canonicalBySlug.size === 0) return html;
  return html.replace(
    /<a\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>([\s\S]*?)<\/a>/gi,
    (full, before: string, quote: string, href: string, after: string, text: string) => {
      const next = canonicalTourHref(href, canonicalBySlug, { anchorText: text });
      if (next === href) return full;
      return `<a${before}href=${quote}${next}${quote}${after}>${text}</a>`;
    }
  );
}

const HTML_FIELD_KEYS = [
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

const BLOCK_FIELD_KEYS = ['post_blocks', 'content_blocks', 'blocks', 'park_blocks', 'page_blocks'] as const;

function repairJsonBlocks(raw: unknown, canonicalBySlug: Map<string, string>): unknown {
  if (typeof raw !== 'string' || !raw.trim()) return raw;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const repaired = repairUnknownBlocks(parsed, canonicalBySlug);
    return JSON.stringify(repaired);
  } catch {
    return repairTourLinksInHtml(raw, canonicalBySlug);
  }
}

function repairUnknownBlocks(value: unknown, canonicalBySlug: Map<string, string>): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => repairUnknownBlocks(item, canonicalBySlug));
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && /<a\s|\/tours\//i.test(value)) {
      return repairTourLinksInHtml(value, canonicalBySlug);
    }
    return value;
  }
  const row = { ...(value as Record<string, unknown>) };
  for (const [key, field] of Object.entries(row)) {
    if (typeof field === 'string' && (key === 'description' || key === 'html' || key === 'content' || /href|body|text/i.test(key))) {
      row[key] = repairTourLinksInHtml(field, canonicalBySlug);
    } else {
      row[key] = repairUnknownBlocks(field, canonicalBySlug);
    }
  }
  return row;
}

/** Repair inline tour links on a safari update / blog row (returns a shallow copy when changed). */
export function repairTourLinksInSafariUpdate(
  record: RecordRow,
  canonicalBySlug: Map<string, string>
): { record: RecordRow; changed: boolean } {
  if (!record || canonicalBySlug.size === 0) return { record, changed: false };
  let changed = false;
  const next: RecordRow = { ...record };

  for (const key of HTML_FIELD_KEYS) {
    const value = next[key];
    if (typeof value !== 'string' || !value.trim()) continue;
    const repaired = repairTourLinksInHtml(value, canonicalBySlug);
    if (repaired !== value) {
      next[key] = repaired;
      changed = true;
    }
  }

  for (const key of BLOCK_FIELD_KEYS) {
    const value = next[key];
    if (value == null || value === '') continue;
    const repaired = repairJsonBlocks(value, canonicalBySlug);
    if (repaired !== value) {
      next[key] = repaired as RecordRow[string];
      changed = true;
    }
  }

  return { record: changed ? next : record, changed };
}