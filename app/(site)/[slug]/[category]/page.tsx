import { Suspense } from 'react';
import { permanentRedirect } from 'next/navigation';
import CategoryPageContent from '@/components/public/CategoryPageContent';
import PublicPageLoader from '@/components/public/PublicPageLoader';
import PublicShellServer from '@/components/public/PublicShellServer';
import type { Metadata } from 'next';
import { countrySlugFromLanding, resolvePublicSlug, titleFromPublicSlug } from '@/lib/cms-routes';
import { countryLabelFromSlug } from '@/lib/country-utils';
import { clampPublicTitle } from '@/lib/public-title';
import { publicCanonicalUrl } from '@/lib/seo-canonical';
import { countryHeroTitle } from '@/lib/country-landing-copy';
import { countryHeroImage } from '@/lib/country-heroes';
import { resolveCountryCategoryCardImage } from '@/lib/category-display-image';
import { getPublicRecordImage } from '@/lib/content-image';
import { loadCategoryPageData, loadStaticCategoryParams } from '@/lib/load-public';
import { preloadPublicHero } from '@/lib/preload-public-hero';
import { rethrowDynamicServerError } from '@/lib/safe-public-load';
import type { RecordRow } from '@/lib/types';

type PageProps = {
  params: { slug: string; category: string };
};

export const revalidate = 900;
export const dynamicParams = true;

export async function generateStaticParams() {
  return loadStaticCategoryParams();
}

function isReservedPublicSlug(slug: string): boolean {
  return slug.toLowerCase() === 'api';
}

export function generateMetadata({ params }: PageProps): Metadata {
  if (isReservedPublicSlug(params.slug)) {
    return { title: 'Eton Safaris', robots: { index: false, follow: false } };
  }
  const countrySlug = countrySlugFromLanding(params.slug) || params.slug;
  const countryName = countryLabelFromSlug(countrySlug) || titleFromPublicSlug(countrySlug);
  const rawName = titleFromPublicSlug(params.category);
  const title = clampPublicTitle(
    rawName.toLowerCase().includes(countryName.toLowerCase()) ? rawName : `${rawName} Safaris in ${countryName}`
  );
  const description = `${title.replace(/\s+\|\s+Eton Safaris$/, '')} with Eton Safaris in ${countryName}. Routes, park time, and stays arranged around your travel dates.`.slice(0, 160);
  const canonical = publicCanonicalUrl(`/${params.slug}/${params.category}`);
  return {
    title: { absolute: title },
    description,
    robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: { title, description, url: canonical },
  };
}

async function CategoryReady({ countrySlug, categorySlug }: { countrySlug: string; categorySlug: string }) {
  const countryName = countryLabelFromSlug(countrySlug) || titleFromPublicSlug(countrySlug);
  let country = {
    name: countryName,
    title: countryHeroTitle(countrySlug, countryName),
    slug: countrySlug,
  } as RecordRow;
  let categories: RecordRow[] = [];
  let tours: RecordRow[] = [];
  let category: RecordRow | null = null;
  try {
    const loaded = await loadCategoryPageData(countrySlug, categorySlug);
    if (loaded.country) country = loaded.country;
    categories = loaded.categories ?? [];
    tours = loaded.tours ?? [];
    category = loaded.category ?? null;
  } catch (error) {
    rethrowDynamicServerError(error);
    console.warn('[Public] Category page failed:', countrySlug, categorySlug, error);
  }
  const heroImage =
    resolveCountryCategoryCardImage(category, { countrySlug, tours }) ||
    getPublicRecordImage(category) ||
    countryHeroImage(countrySlug, country) ||
    '';
  preloadPublicHero(heroImage);
  return (
    <CategoryPageContent
      slug={countrySlug}
      country={country}
      categorySlug={categorySlug}
      heroImage={heroImage}
      initialCategories={categories}
      initialTours={tours}
      initialCategory={category}
      serverPreloaded={tours.length > 0}
    />
  );
}

export default function CountryCategoryPage({ params }: PageProps) {
  if (isReservedPublicSlug(params.slug)) permanentRedirect('/destinations');
  const resolved = resolvePublicSlug(params.slug);
  const countrySlug = resolved?.countrySlug || countrySlugFromLanding(params.slug) || params.slug;
  return (
    <PublicShellServer>
      <Suspense fallback={<PublicPageLoader />}>
        <CategoryReady countrySlug={countrySlug} categorySlug={params.category} />
      </Suspense>
    </PublicShellServer>
  );
}
