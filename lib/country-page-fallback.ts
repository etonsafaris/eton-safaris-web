import { countryLabelFromSlug } from '@/lib/country-utils';
import type { RecordRow } from '@/lib/types';

export type CountryPageData = {
  country: RecordRow | null;
  categories: RecordRow[];
  tours: RecordRow[];
  parks: RecordRow[];
  places: RecordRow[];
  stays: RecordRow[];
};

export const EMPTY_COUNTRY_PAGE_DATA: CountryPageData = {
  country: null,
  categories: [],
  tours: [],
  parks: [],
  places: [],
  stays: [],
};

export function isCountryPageDataSparse(data: CountryPageData): boolean {
  return (
    data.categories.length === 0 &&
    data.tours.length === 0 &&
    data.parks.length === 0 &&
    data.places.length === 0 &&
    (data.stays || []).length === 0
  );
}

export function withCountryPageFallback(data: CountryPageData, slug: string): CountryPageData {
  const name = countryLabelFromSlug(slug) || slug;
  const currentName = String(data.country?.name || data.country?.title || '').trim();
  const useLabel = !currentName || currentName.toLowerCase() === slug.toLowerCase();
  const country =
    data.country
      ? {
          ...data.country,
          slug: data.country.slug || slug,
          name: useLabel ? name : data.country.name || name,
          title: useLabel ? name : data.country.title || name,
        }
      : ({
          name,
          title: name,
          slug,
          status: 'published',
        } as RecordRow);
  return { ...data, country };
}
