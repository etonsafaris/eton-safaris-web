import { permanentRedirect } from 'next/navigation';
import CountryPageContent from '@/components/public/CountryPageContent';
import PublicShellServer from '@/components/public/PublicShellServer';
import { countrySlugFromLanding, isDedicatedLandingCountry, publicSlugFromInput } from '@/lib/cms-routes';
import { countryHeroTitle } from '@/lib/country-landing-copy';
import { countryHeroImage } from '@/lib/country-heroes';
import { EMPTY_COUNTRY_PAGE_DATA, withCountryPageFallback } from '@/lib/country-page-fallback';
import { loadDestinationCountryPage } from '@/lib/load-public';
import { countryLabelFromSlug } from '@/lib/country-utils';
import { preloadPublicHero } from '@/lib/preload-public-hero';
import type { RecordRow } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 30;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export default async function DestinationCountryPage({ params }: { params: { slug: string } }) {
  const slug = countrySlugFromLanding(params.slug) || publicSlugFromInput(params.slug);
  if (!slug || !isDedicatedLandingCountry(slug)) permanentRedirect('/destinations');
  const name = countryLabelFromSlug(slug) || slug;
  const loaded = withCountryPageFallback(
    await loadDestinationCountryPage(slug).catch(() => EMPTY_COUNTRY_PAGE_DATA),
    slug
  );
  const country = (loaded.country || {
    name,
    title: countryHeroTitle(slug, name),
    slug,
    status: 'published',
  }) as RecordRow;
  const heroImage = countryHeroImage(slug, country) || '';
  preloadPublicHero(heroImage);

  return (
    <PublicShellServer>
      <CountryPageContent
        key={slug}
        slug={slug}
        country={country}
        heroImage={heroImage}
        initialCategories={loaded.categories}
        initialTours={loaded.tours}
        initialParks={loaded.parks}
        initialPlaces={loaded.places}
        initialStays={loaded.stays}
      />
    </PublicShellServer>
  );
}
