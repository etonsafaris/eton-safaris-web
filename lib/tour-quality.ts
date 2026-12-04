/** Generated tour addresses that name the wrong country or repeat keyword filler. */

type TourIdentity = {
  title?: unknown;
  name?: unknown;
  slug?: unknown;
  seo_slug?: unknown;
};

export function isLowQualityGeneratedTour(record: TourIdentity | null | undefined): boolean {
  if (!record) return false;
  const blob = [record.title, record.name, record.slug, record.seo_slug]
    .map((value) => String(value || ''))
    .join(' ')
    .toLowerCase();
  if (!blob.trim()) return false;
  if (/focus-across|focus-in|itineraries-focus|guided-time|prices-focus|how-much-is|nambia|(?<!i)sland/.test(blob)) return true;

  const gorilla = /\bgorilla/.test(blob);
  const realGorillaCountry = /uganda|rwanda|congo|bwindi|mgahinga|volcanoes|virunga/.test(blob);
  if (gorilla && /kenya|mafia|amboseli/.test(blob) && !realGorillaCountry) return true;
  if (/chimp/.test(blob) && /machame/.test(blob)) return true;
  return false;
}
