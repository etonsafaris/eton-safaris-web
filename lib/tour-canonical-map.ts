import { isGoogleOnlyTour, isPublishedRecord, publicRecordSlug, slugify } from '@/lib/data-server';
import { tourDuplicateKey, uniqueTourCopies } from '@/lib/tour-quality';
import type { RecordRow } from '@/lib/types';

function slugVariants(record: RecordRow): string[] {
  const values = [record.slug, record.seo_slug, publicRecordSlug(record), record.id].map((value) =>
    String(value || '').trim()
  );
  return values.filter(Boolean);
}

/** Every public tour slug variant points at the kept copy of that package. */
export function buildTourSlugCanonicalMap(tours: RecordRow[]): Map<string, string> {
  const visible = (tours || []).filter((row) => row && isPublishedRecord(row) && !isGoogleOnlyTour(row));
  const groups = new Map<string, RecordRow[]>();
  for (const tour of visible) {
    const key = tourDuplicateKey(tour);
    const list = groups.get(key);
    if (list) list.push(tour);
    else groups.set(key, [tour]);
  }

  const map = new Map<string, string>();
  for (const list of groups.values()) {
    const keeper = uniqueTourCopies(list)[0];
    if (!keeper) continue;
    const canonical = slugify(publicRecordSlug(keeper));
    if (!canonical) continue;
    for (const tour of list) {
      for (const variant of slugVariants(tour)) {
        const needle = slugify(variant);
        if (!needle || needle === canonical) continue;
        map.set(needle, canonical);
      }
    }
  }
  return map;
}

export function tourSlugCanonicalMapToObject(map: Map<string, string>): Record<string, string> {
  return Object.fromEntries(map);
}

export function tourSlugCanonicalMapFromObject(object: Record<string, string> | null | undefined): Map<string, string> {
  return new Map(Object.entries(object || {}).filter(([from, to]) => from && to && from !== to));
}