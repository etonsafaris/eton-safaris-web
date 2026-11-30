import { Suspense } from 'react';
import { permanentRedirect } from 'next/navigation';
import CategoryPageContent from '@/components/public/CategoryPageContent';
import PublicPageLoader from '@/components/public/PublicPageLoader';
import PublicShellServer from '@/components/public/PublicShellServer';
import type { Metadata } from 'next';
import { countrySlugFromLanding, resolvePublicSlug, titleFromPublicSlug } from '@/lib/cms-routes';
import { countryCategoryPath, countryLabelFromSlug } from '@/lib/country-utils';
import { getRecordTitle, pickString } from '@/lib/data';
import { categorySeoTitle, isWeakPublicDescription, polishPublicDescription } from '@/lib/public-seo-copy';
import { metadataFromSeo } from '@/lib/seo-public';
import { seoValuesFromRecord } from '@/lib/seo';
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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (isReservedPublicSlug(params.slug)) {
    return { title: 'Eton Safaris', robots: { index: false, follow: false } };
  }
  const countrySlug = countrySlugFromLanding(params.slug) || params.slug;
  const countryName = countryLabelFromSlug(countrySlug) || titleFromPublicSlug(countrySlug);
  let category: RecordRow | null = null;
  try {
    const loaded = await loadCategoryPageData(countrySlug, params.category);
    category = loaded.category;
  } catch {
    category = null;
  }
  const rawName = category ? getRecordTitle(category) : titleFromPublicSlug(params.category);
  const title = categorySeoTitle(rawName, countryName);
  const stored = category
    ? pickString(category, ['meta_description', 'excerpt', 'description']).replace(/<[^>]+>/g, ' ')
    : '';
  const fallback = `${title} with Eton Safaris in ${countryName}. Routes, park time, and stays arranged around your travel dates.`;
  const description = polishPublicDescription(isWeakPublicDescription(stored) ? '' : stored, fallback);
  const path = category
    ? countryCategoryPath(countrySlug, category)
    : `/${params.slug}/${params.category}`;
  const values = seoValuesFromRecord((category || {}) as Record<string, unknown>);
  values.meta_description = description;
  values.og_description = description;
  values.seo_title = title;
  values.canonical_url = '';
  return metadataFromSeo(values, { title, description, path });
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
