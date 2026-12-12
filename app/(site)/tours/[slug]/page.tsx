import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import TourDetailClient from './TourDetailClient';
import PublicPageLoader from '@/components/public/PublicPageLoader';
import PublicShellServer from '@/components/public/PublicShellServer';
import { getPublicRecordImage } from '@/lib/content-image';
import { loadStaticTourParams, loadTourDetailResilient } from '@/lib/load-public';
import { preloadPublicHero } from '@/lib/preload-public-hero';
import { rethrowDynamicServerError } from '@/lib/safe-public-load';

/** The route paints immediately. The saved tour and the tours below stream in. */
export const revalidate = 900;
export const dynamicParams = true;

type PageProps = { params: { slug: string } };

export async function generateStaticParams() {
  try {
    return await loadStaticTourParams();
  } catch (error) {
    console.warn('[Public] Tour static params failed:', error);
    return [];
  }
}

async function TourDetailReady({ slug }: { slug: string }) {
  let tour = null;
  let related: Awaited<ReturnType<typeof loadTourDetailResilient>>['related'] = [];
  try {
    const loaded = await loadTourDetailResilient(slug);
    if ('missing' in loaded && loaded.missing) notFound();
    tour = loaded.tour;
    related = loaded.related ?? [];
  } catch (error) {
    rethrowDynamicServerError(error);
    console.warn('[Public] Tour detail failed:', slug, error);
  }
  const heroImage = getPublicRecordImage(tour) || '';
  preloadPublicHero(heroImage);
  return (
    <TourDetailClient
      key={slug}
      embedded
      initialTour={tour}
      initialRelated={related}
      initialHeroImage={heroImage}
    />
  );
}

export default function TourDetailPage({ params }: PageProps) {
  const slug = params?.slug?.trim() ?? '';
  if (!slug) permanentRedirect('/tours');

  return (
    <PublicShellServer>
      <Suspense fallback={<PublicPageLoader />}>
        <TourDetailReady slug={slug} />
      </Suspense>
    </PublicShellServer>
  );
}
