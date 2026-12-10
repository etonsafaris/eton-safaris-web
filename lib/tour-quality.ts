/** Generated tour addresses that name the wrong country or repeat keyword filler. */

type TourIdentity = {
  id?: unknown;
  title?: unknown;
  name?: unknown;
  slug?: unknown;
  seo_slug?: unknown;
  country?: unknown;
  destination?: unknown;
  created_date?: unknown;
  created_at?: unknown;
  is_featured?: unknown;
  is_popular?: unknown;
  show_on_landing?: unknown;
  image_url?: unknown;
};

export function isLowQualityGeneratedTour(record: TourIdentity | null | undefined): boolean {
  if (!record) return false;
  const blob = [record.title, record.name, record.slug, record.seo_slug]
    .map((value) => String(value || ''))
    .join(' ')
    .toLowerCase();
  if (!blob.trim()) return false;
  if (
    /focus-across|focus-in|itineraries-focus|guided-time|prices-focus|how-much-is|nambia|prices focus|focus across|guided time|how much is|(?<!i)sland/.test(
      blob
    )
  ) {
    return true;
  }

  const gorilla = /\bgorilla/.test(blob);
  const realGorillaCountry = /uganda|rwanda|congo|bwindi|mgahinga|volcanoes|virunga/.test(blob);
  if (gorilla && /kenya|mafia|amboseli/.test(blob) && !realGorillaCountry) return true;
  if (/chimp/.test(blob) && /machame/.test(blob)) return true;
  return false;
}

function countryKey(record: TourIdentity): string {
  return String(record.country || record.destination || '')
    .trim()
    .toLowerCase();
}

function createdStamp(record: TourIdentity): string {
  return String(record.created_date || record.created_at || '');
}

function plainTitle(record: TourIdentity): string {
  return String(record.title || record.name || record.slug || record.seo_slug || '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same package wording, ignoring the day count, is one tour copied again. */
export function tourDuplicateKey(record: TourIdentity): string {
  const country = countryKey(record) || 'unassigned';
  const title = plainTitle(record).replace(/^\d+\s+day\b/, '').replace(/\s+/g, ' ').trim();
  return `${country}::${title}`;
}

function keepRank(record: TourIdentity): number {
  let rank = 0;
  if (!isLowQualityGeneratedTour(record)) rank += 8;
  if (record.is_featured || record.is_popular || record.show_on_landing) rank += 4;
  if (record.image_url) rank += 2;
  return rank;
}

/** Keep one copy of each distinct package. Different tours stay. */
export function uniqueTourCopies<T extends TourIdentity>(tours: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const tour of tours || []) {
    if (!tour) continue;
    const key = tourDuplicateKey(tour);
    const list = groups.get(key);
    if (list) list.push(tour);
    else groups.set(key, [tour]);
  }

  const chosen: T[] = [];
  for (const list of groups.values()) {
    const ranked = list.slice().sort((a, b) => {
      const rank = keepRank(b) - keepRank(a);
      if (rank) return rank;
      return createdStamp(a).localeCompare(createdStamp(b));
    });
    if (ranked[0]) chosen.push(ranked[0]);
  }
  return chosen;
}
