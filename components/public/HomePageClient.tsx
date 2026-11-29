'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Carousel from '@/components/public/Carousel';
import { FastCoverImage } from '@/components/public/FastCoverImage';
import HomePageImage from '@/components/public/HomePageImage';
import TourSearchBar from '@/components/public/TourSearchBar';
import SectionHeading from '@/components/public/SectionHeading';
import TestimonialsSection from '@/components/public/TestimonialsSection';
import TourCard from '@/components/public/TourCard';
import PageFaqList from '@/components/public/PageFaqList';
import type { HomeHeroSlide } from '@/lib/home-hero-slides';
import { resolveHomePageContent, safeHeroSlides } from '@/lib/home-page-payload';
import { useHomePageContent } from '@/components/public/useHomePageContent';
import { useHomePageRecovery } from '@/lib/use-home-page-recovery';
import type { HomePageContent } from '@/lib/home-page-content';
import { destinationPublicPath } from '@/lib/cms-routes';
import { stashPublicReadRecord } from '@/lib/public-read-prefill';
import { canonicalCountrySlug, publicCountrySlug, publicCountryLabel } from '@/lib/country-utils';
import { PUBLIC_SITE_LABELS } from '@/lib/collections';
import {
  destinationListingRows,
  mergePublicDestinations,
  publicDestinationNames,
} from '@/lib/public-destinations';
import {
  getRecordImage,
  getRecordTitle,
  pickString,
  pickPlainText,
  publicRecordSlug,
  recordCardBlurb,
  recordPublishedAt,
} from '@/lib/data';
import { formatPublishedDate } from '@/components/public/PostMetaBar';
import { countryHeroImage } from '@/lib/country-heroes';
import { resolvePublicHeroCarouselImage } from '@/lib/public-image';
import { heroImageSrc } from '@/lib/responsive-image';
import { countryCardRemoteFallback } from '@/lib/country-hero-fallback';
import { stripPublicMoney } from '@/lib/public-money';
import { selectHomePopularTours } from '@/lib/home-featured-tours';
import { readHomeViewSnapshot, writeHomeViewSnapshot } from '@/lib/home-view-cache';
import type { RecordRow } from '@/lib/types';

type HomePageClientProps = {
  initialHeroSlides: HomeHeroSlide[];
  initialCountries: RecordRow[];
  initialTours: RecordRow[];
  initialUpdates: RecordRow[];
  initialCategories: RecordRow[];
  initialHomeContent?: HomePageContent | null;
  needsClientRefresh?: boolean;
};

function seedFromSnapshot<T extends RecordRow[]>(incoming: T, cached: T | undefined): T {
  return (incoming?.length ? incoming : cached?.length ? cached : incoming) as T;
}

export default function HomePageClient({
  initialHeroSlides,
  initialCountries,
  initialTours,
  initialUpdates,
  initialCategories,
  initialHomeContent,
  needsClientRefresh = false,
}: HomePageClientProps) {
  const cached = useMemo(() => readHomeViewSnapshot(), []);
  const seededHeroSlides = useMemo(() => {
    const initial = safeHeroSlides(initialHeroSlides ?? []);
    if (initial.length) return initial;
    return safeHeroSlides(cached?.heroSlides ?? []);
  }, [initialHeroSlides, cached]);

  const [slide, setSlide] = useState(0);
  const liveHomeContent = useHomePageContent(initialHomeContent ?? cached?.homeContent ?? null);
  const homeContent = useMemo(
    () => resolveHomePageContent(liveHomeContent),
    [liveHomeContent]
  );

  const initialPayload = useMemo(
    () => ({
      countries: seedFromSnapshot(initialCountries ?? [], cached?.countries),
      tours: seedFromSnapshot(initialTours ?? [], cached?.tours),
      updates: seedFromSnapshot(initialUpdates ?? [], cached?.updates),
      categories: seedFromSnapshot(initialCategories ?? [], cached?.categories),
    }),
    [initialCategories, initialCountries, initialTours, initialUpdates, cached]
  );

  const hasFullPaint =
    initialPayload.tours.length > 0 &&
    initialPayload.countries.length > 0 &&
    seededHeroSlides.length > 0;

  const { data: liveData, heroSlides: recoveredHeroSlides, pending } = useHomePageRecovery({
    initialData: initialPayload,
    initialHeroSlides: seededHeroSlides,
    // Never refetch when SSR or snapshot already painted every section.
    needsClientRefresh: Boolean(needsClientRefresh && !hasFullPaint),
  });

  const countries = liveData.countries.length ? liveData.countries : initialPayload.countries;
  const tours = liveData.tours.length ? liveData.tours : initialPayload.tours;
  const updates = liveData.updates.length ? liveData.updates : initialPayload.updates;
  const categories = liveData.categories.length ? liveData.categories : initialPayload.categories;

  const heroSlides = useMemo(() => {
    const fromRecovery = (recoveredHeroSlides ?? []).filter((item) =>
      Boolean(resolvePublicHeroCarouselImage(item?.image))
    );
    if (fromRecovery.length) return fromRecovery;
    return seededHeroSlides;
  }, [recoveredHeroSlides, seededHeroSlides]);

  useEffect(() => {
    if (!tours.length) return;
    writeHomeViewSnapshot({
      heroSlides: heroSlides.length ? heroSlides : seededHeroSlides,
      countries,
      tours,
      updates,
      categories,
      homeContent,
    });
  }, [heroSlides, seededHeroSlides, countries, tours, updates, categories, homeContent]);

  useEffect(() => {
    if (heroSlides.length < 2) return undefined;
    const next = heroSlides[(slide + 1) % heroSlides.length]?.image;
    if (!next) return undefined;
    const img = new window.Image();
    img.decoding = 'async';
    img.src = heroImageSrc(next, 58);
    return undefined;
  }, [heroSlides, slide]);

  useEffect(() => {
    if (heroSlides.length === 0) return undefined;
    const timer = setInterval(() => setSlide((value) => (value + 1) % heroSlides.length), 7000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  function goHero(next: number) {
    if (heroSlides.length === 0) return;
    setSlide(((next % heroSlides.length) + heroSlides.length) % heroSlides.length);
  }

  const destinationOptions = useMemo(
    () => publicDestinationNames(mergePublicDestinations(countries)),
    [countries]
  );

  const current = heroSlides?.[slide] ?? heroSlides?.[0];

  const featuredTours = useMemo(() => selectHomePopularTours(tours ?? [], 12), [tours]);

  const tourItems = useMemo(
    () =>
      (featuredTours ?? [])
        ?.map?.((tour, index) => (tour ? <TourCard key={String(tour?.id ?? index)} tour={tour} /> : null))
        ?.filter(Boolean) ?? [],
    [featuredTours]
  );

  const destinationRows = useMemo(() => destinationListingRows(countries ?? []), [countries]);

  const blogItems = (updates ?? [])?.map((post, index) => {
    const image = post ? getRecordImage(post) : '';
    const slug = post ? publicRecordSlug(post) || String(post?.id ?? '') : '';
    return (
      <Link
        key={String(post?.id ?? index)}
        href={`/safari-updates/${slug}`}
        onClick={() => post && stashPublicReadRecord('safari_updates', post)}
        className="group block h-full overflow-hidden bg-white shadow-sm transition-shadow hover:shadow-xl"
      >
        {image ? (
          <HomePageImage
            src={image}
            alt=""
            variant="card"
            sizes="(max-width: 640px) 100vw, 25vw"
            width={640}
            height={480}
            className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center bg-gray-100 text-sm text-gray-400">
            No image
          </div>
        )}
        <div className="p-4">
          {post && recordPublishedAt(post) ? (
            <p className="text-xs text-gray-400">{formatPublishedDate(recordPublishedAt(post))}</p>
          ) : null}
          <h4 className="mt-1 font-serif text-lg font-bold text-[#333]">{post ? getRecordTitle(post) : ''}</h4>
          <p className="mt-2 line-clamp-2 text-sm text-[#666]">
            {post ? stripPublicMoney(pickPlainText(post, ['excerpt', 'description', 'content'])) : ''}
          </p>
        </div>
      </Link>
    );
  });

  const destinationItems = (destinationRows ?? [])?.map((country, index) => {
    const slug =
      publicCountrySlug(country) ||
      canonicalCountrySlug(publicCountryLabel(country as RecordRow)) ||
      '';
    const countryImage =
      countryHeroImage(slug, country as RecordRow) || countryCardRemoteFallback(slug);
    const countryLabel = publicCountryLabel(country as RecordRow, slug);
    return (
      <Link key={slug || String(country.id ?? index)} href={destinationPublicPath(slug)} className="group block h-full">
        <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-sm">
          {countryImage ? (
            <HomePageImage
              src={countryImage}
              alt={countryLabel ? `Safari tours in ${countryLabel}` : ''}
              variant="card"
              allowCarouselFallback
              sizes="(max-width: 768px) 100vw, 33vw"
              width={800}
              height={500}
              priority={false}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gray-100 text-sm text-gray-400">No image</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#141612]/80 via-[#141612]/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <h4 className="mb-1 font-serif text-2xl font-bold text-white">
              {publicCountryLabel(country as RecordRow, slug)}
            </h4>
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">
              {pickString(country, ['tagline', 'subtitle'])}
            </p>
          </div>
        </div>
        <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-[#666]">
          {stripPublicMoney(
            pickPlainText(country, ['tagline', 'description_title', 'excerpt', 'description']) ||
              recordCardBlurb(country as RecordRow)
          )}
        </p>
        <span className="text-xs font-semibold uppercase tracking-widest text-moss group-hover:text-[#4a6b3a]">
          Popular Tour
        </span>
      </Link>
    );
  });

  return (
    <>
      <section className="relative min-h-[640px] overflow-hidden bg-[#102820] md:min-h-[760px]">
        <FastCoverImage src={current?.image} alt="" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c241c]/85 via-[#0c241c]/50 to-[#0c241c]/30" />
        <button
          type="button"
          onClick={() => goHero(slide - 1)}
          className="absolute left-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/30 p-3 text-white hover:bg-black/45"
          aria-label="Previous hero slide"
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          onClick={() => goHero(slide + 1)}
          className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/30 p-3 text-white hover:bg-black/45"
          aria-label="Next hero slide"
        >
          <ChevronRight />
        </button>
        <div className="relative z-10 mx-auto flex min-h-[640px] max-w-6xl flex-col justify-end px-4 pb-16 pt-16 md:min-h-[760px] md:px-6 md:pb-20">
          <h1 className="max-w-3xl font-serif text-4xl font-medium leading-[1.08] text-white md:text-6xl">
            {current?.title || 'Eton Safaris'}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 md:text-lg">
            {current?.subtitle || 'Crafted safaris across Africa.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={current?.href ?? '/tours'}
              className="inline-flex rounded-full bg-[#e6b325] px-5 py-3 text-sm font-semibold text-[#1c1915] hover:bg-[#f0c84a]"
            >
              {current?.cta ?? 'Tours'}
            </Link>
            <Link
              href="/request-a-quote"
              className="inline-flex rounded-full border border-white/80 px-5 py-3 text-sm font-semibold text-white hover:border-[#e6b325] hover:text-[#e6b325]"
            >
              {PUBLIC_SITE_LABELS.getInTouch}
            </Link>
          </div>
          <div className="mt-5 flex gap-2">
            {(heroSlides ?? [])?.map?.((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goHero(index)}
                className={`relative z-20 h-2.5 w-2.5 rounded-full ${index === slide ? 'bg-[#e6b325]' : 'bg-white/50'}`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          <TourSearchBar
            variant="hero"
            className="mt-8"
            tours={tours ?? []}
            categories={categories ?? []}
            destinations={destinationOptions ?? []}
          />
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeading label="Popular Tours" title="Explore Our Most Popular Tours" />
          <div className="mt-10">
            <Carousel
              instant
              items={tourItems}
              itemsPerView={{ sm: 1, md: 2, lg: 4 }}
              emptyMessage={
                pending || tours.length > 0
                  ? undefined
                  : 'Popular East Africa tours are loading. Refresh in a moment or browse all tours.'
              }
            />
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeading label="Find tours by" title="Destination" />
          <div className="mt-10">
            <Carousel
              instant
              items={destinationItems}
              itemsPerView={{ sm: 1, md: 2, lg: 3 }}
            />
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 rounded-full bg-moss px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:bg-[#4a6b3a]"
            >
              {PUBLIC_SITE_LABELS.moreGetaways} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4">
          <SectionHeading label="Stay up to date with" title={PUBLIC_SITE_LABELS.blogPosts} />
          <div className="mt-10">
            <Carousel
              instant
              items={blogItems}
              itemsPerView={{ sm: 1, md: 2, lg: 4 }}
            />
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/safari-updates"
              className="inline-flex items-center gap-2 border-2 border-moss px-8 py-3 text-xs font-semibold uppercase tracking-widest text-moss hover:bg-moss hover:text-white"
            >
              More Updates
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-8">
        <PageFaqList faqs={homeContent?.faqs ?? []} tone="light" />
      </section>

      <TestimonialsSection />
    </>
  );
}
