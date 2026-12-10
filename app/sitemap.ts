import type { MetadataRoute } from 'next';
import { destinationPublicPath } from '@/lib/cms-routes';
import { NAV_COUNTRIES, OTHER_DESTINATIONS } from '@/lib/collections';
import { categoryMatchesCountry, countryCategoryPath, canonicalCountrySlug } from '@/lib/country-utils';
import {
  isLanguagePost,
  pickString,
  publicRecordSlug,
  recordPublishedAt,
  safariUpdatePublicPath,
} from '@/lib/data';
import { mergePublicDestinations, seededDestinations } from '@/lib/public-destinations';
import {
  indexableContentKindForTable,
  shouldIndexPublicRecord,
  sitemapPriorityForRecord,
} from '@/lib/public-indexing';
import { coreSitemapEntries, sitemapEntry } from '@/lib/sitemap-core';
import { db } from '@/lib/supabase/pool';
import { uniqueTourCopies } from '@/lib/tour-quality';
import type { RecordRow } from '@/lib/types';
import { isNextProductionBuild } from '@/lib/build-phase';

/** Never block Google or the public site — sitemap must always return 200 quickly. */
export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const maxDuration = 60;

const SITEMAP_QUERY_MS = 8000;
const SITEMAP_TOTAL_MS = 50000;
const CATALOG_SITEMAP_LIMIT = 3000;

const PRIVATE_SITEMAP_PATH = /^\/(admin|login|dashboard|payment|invite|quote|landing|api|agents|verify|tours\/compare)(\/|$)/;

export { coreSitemapEntries } from '@/lib/sitemap-core';

function withBudget<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

async function queryRows(sql: string): Promise<RecordRow[]> {
  try {
    const result = await db.query<RecordRow>(sql);
    return Array.isArray(result?.rows) ? result.rows : [];
  } catch (error) {
    console.error('[sitemap] Query failed, skipping this catalog:', error);
    return [];
  }
}

async function sitemapQuery(sql: string): Promise<RecordRow[]> {
  return withBudget(queryRows(sql), SITEMAP_QUERY_MS, [] as RecordRow[]);
}

function recordDate(row: RecordRow | null | undefined) {
  try {
    const raw =
      pickString(row || {}, ['updated_date', 'updated_at', 'modified_at']) ||
      recordPublishedAt(row || {}) ||
      pickString(row || {}, ['created_date', 'created_at']);
    const date = raw ? new Date(raw) : new Date();
    return Number.isNaN(date.getTime()) ? new Date() : date;
  } catch {
    return new Date();
  }
}

function indexableRow(
  table: string,
  row: RecordRow | null | undefined,
  path: string | null | undefined,
  basePriority: number,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'weekly'
) {
  try {
    if (!row || !path) return null;
    const kind = indexableContentKindForTable(table);
    if (!kind || !shouldIndexPublicRecord(row, kind)) return null;
    return sitemapEntry(
      path,
      recordDate(row),
      sitemapPriorityForRecord(row, kind, basePriority),
      changeFrequency
    );
  } catch {
    return null;
  }
}

function slugPath(base: string, row: RecordRow | null | undefined) {
  try {
    const slug =
      publicRecordSlug(row || {}) ||
      pickString(row || {}, ['slug', 'seo_slug']) ||
      '';
    if (!slug) return null;
    return `${base}/${slug.replace(/^\//, '')}`;
  } catch {
    return null;
  }
}

function dedupeSitemap(items: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  return (items || []).filter((item) => {
    if (!item?.url || seen.has(item.url)) return false;
    try {
      const path = new URL(item.url).pathname;
      if (PRIVATE_SITEMAP_PATH.test(path)) return false;
      if (!item.url.startsWith('https://www.etonsafaris.com')) return false;
    } catch {
      return false;
    }
    seen.add(item.url);
    return true;
  });
}

async function fetchCatalog(tables: string | string[], extraSelect = '', limit = CATALOG_SITEMAP_LIMIT) {
  const extras = extraSelect ? `, ${extraSelect}` : '';
  for (const table of Array.isArray(tables) ? tables : [tables]) {
    const attempts = [
      `SELECT slug, seo_slug, updated_date, created_date${extras} FROM ${table} LIMIT ${limit}`,
      `SELECT seo_slug AS slug, seo_slug${extras} FROM ${table} LIMIT ${limit}`,
      `SELECT slug${extras} FROM ${table} LIMIT ${limit}`,
    ];
    for (const sql of attempts) {
      const rows = await sitemapQuery(sql);
      if (rows.length) return rows;
    }
  }
  return [];
}

async function buildSitemapLive(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [tours, parks, stays, posts, places, pages, categories, countries] = await Promise.all([
    withBudget(
      sitemapQuery(
        `SELECT id, title, slug, seo_slug, country, created_date, updated_date FROM tours LIMIT 4000`
      ).then((rows) => uniqueTourCopies(rows)),
      SITEMAP_QUERY_MS,
      [] as RecordRow[]
    ),
    fetchCatalog(['national_park', 'national_parks', 'parks']),
    fetchCatalog('accommodations'),
    fetchCatalog('safari_updates'),
    fetchCatalog('explore'),
    fetchCatalog('pages'),
    fetchCatalog('categories', 'country'),
    fetchCatalog('countries', 'name', 200),
  ]);

  let publicDestinations = seededDestinations();
  try {
    publicDestinations = mergePublicDestinations(countries);
  } catch {
    /* keep seeded */
  }

  const hubs = coreSitemapEntries(now).filter((item) => !/\/destinations\/[^/]+$/.test(item?.url || ''));
  const destinationEntries = (publicDestinations || []).map((item) => {
    try {
      return sitemapEntry(destinationPublicPath(item?.slug), null, item?.slug === 'uganda' ? 0.9 : 0.85);
    } catch {
      return null;
    }
  });

  const dynamicEntries = [
    ...(tours || []).map((row) => indexableRow('tours', row, slugPath('/tours', row), 0.8)),
    ...(parks || []).map((row) => indexableRow('national_park', row, slugPath('/parks', row), 0.7)),
    ...(stays || []).map((row) => indexableRow('accommodations', row, slugPath('/accommodations', row), 0.6)),
    ...(posts || []).map((row) => {
      try {
        if (isLanguagePost(row)) return null;
        const path = safariUpdatePublicPath(row);
        return path && path !== '/safari-updates'
          ? indexableRow('safari_updates', row, path, 0.6, 'weekly')
          : null;
      } catch {
        return null;
      }
    }),
    ...(places || []).map((row) => indexableRow('explore', row, slugPath('/explore', row), 0.6)),
    ...(pages || []).map((row) => {
      try {
        const slug = pickString(row, ['slug']).replace(/^\//, '');
        if (!slug || slug === 'safari-updates/rss.xml' || slug.endsWith('rss.xml')) return null;
        if (slug === 'contact-us' || slug === 'community-support' || slug === 'tours-and-travel-agency') return null;
        return indexableRow('pages', row, `/${slug}`, 0.8);
      } catch {
        return null;
      }
    }),
    ...(categories || []).map((row) => {
      try {
        const assigned =
          canonicalCountrySlug(pickString(row, ['country'])) ||
          [...NAV_COUNTRIES, ...OTHER_DESTINATIONS].map((item) => item.slug).find((slug) =>
            categoryMatchesCountry(row, slug)
          ) ||
          '';
        const path = assigned ? countryCategoryPath(assigned, row) : null;
        return path ? indexableRow('categories', row, path, 0.7) : null;
      } catch {
        return null;
      }
    }),
  ].filter((item): item is MetadataRoute.Sitemap[number] => Boolean(item));

  return dedupeSitemap([
    ...hubs,
    ...destinationEntries.filter((item): item is MetadataRoute.Sitemap[number] => Boolean(item)),
    ...dynamicEntries,
  ]);
}

/**
 * Automated sitemap for Google. Queries Aiven for every public slug.
 * Timed fallbacks keep this from 500ing or stalling the public site.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const core = coreSitemapEntries();
  if (isNextProductionBuild()) return core;

  try {
    const full = await withBudget(buildSitemapLive(), SITEMAP_TOTAL_MS, core);
    return Array.isArray(full) && full.length ? full : core;
  } catch (error) {
    console.error('Sitemap compilation fallback activated:', error);
    return core?.length
      ? core
      : [{ url: 'https://www.etonsafaris.com', lastModified: new Date(), changeFrequency: 'daily', priority: 1 }];
  }
}
