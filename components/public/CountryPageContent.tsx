'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { resolveCountryCategoryCardImage } from '@/lib/category-display-image';
import AmazingSafaris from '@/components/public/AmazingSafaris';
import Carousel from '@/components/public/Carousel';
import SafariCategoryCard from '@/components/public/SafariCategoryCard';
import Link from 'next/link';
import PageHero from '@/components/public/PageHero';
import CountrySectionHeading from '@/components/public/CountrySectionHeading';
import PlaceCard from '@/components/public/PlaceCard';
import { countryPlacePath } from '@/lib/cms-routes';
import { countryHeroImage, isCountryPageShellCountry } from '@/lib/country-heroes';
import { countryHeroTitle } from '@/lib/country-landing-copy';
import { ugandaParkRecords } from '@/lib/uganda-parks';
import {
  showExploreOnCountryPages,
  showParksOnCountryPages,
  showStaysOnCountryPages,
} from '@/lib/public-discovery-policy';
import { categoryPublicSlug, countryCategoryPath, publicCountryLabel } from '@/lib/country-utils';
import { useCmsPageReload } from '@/lib/use-cms-page-reload';
import { resolveCountryDescriptionHtml } from '@/lib/country-page-copy';
import { COUNTRY_SPECIALISTS_LINE } from '@/lib/country-landing-copy';
import { parseCmsPageExtras } from '@/lib/cms-page-model';
import { bestFaqsFor, limitFaqs } from '@/lib/best-faqs';
import {
  getRecordImage,
  getRecordTitle,
  pickString,
  publicRecordSlug,
  recordCardBlurb,
  visibleRecordHtml,
} from '@/lib/data';
import { useEnsurePublishedAt } from '@/lib/use-ensure-published-at';
import { publicBodyHtml } from '@/lib/embedded-content';
import PublicHtml from '@/components/public/PublicHtml';
import PageFaqList from '@/components/public/PageFaqList';
import { fetchJsonSafe } from '@/lib/safe-client-fetch';
import { bestTimeToVisit } from '@/lib/country-planning';
import type { RecordRow } from '@/lib/types';

const EMPTY_ROWS: RecordRow[] = [];

type CountryPageContentProps = {
  slug: string;
  country: RecordRow | null;
  heroTitle?: string;
  heroImage?: string;
  initialCategories?: RecordRow[];
  initialTours?: RecordRow[];
  initialParks?: RecordRow[];
  initialPlaces?: RecordRow[];
  initialStays?: RecordRow[];
  /** False on the Suspense shell so empty copy does not flash before CMS rows arrive. */
  contentReady?: boolean;
};

function toProseHtml(value: string) {
  const cleaned = publicBodyHtml(value).trim();
  if (!cleaned) return '';
  if (/<[a-z][\s\S]*>/i.test(cleaned)) return cleaned;
  return cleaned
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export default function CountryPageContent({
  slug,
  country: countryProp,
  heroTitle,
  heroImage = '',
  initialCategories = EMPTY_ROWS,
  initialTours = EMPTY_ROWS,
  initialParks = EMPTY_ROWS,
  initialPlaces = EMPTY_ROWS,
  initialStays = EMPTY_ROWS,
  contentReady = true,
}: CountryPageContentProps) {
  const [country, setCountry] = useState<RecordRow | null>(countryProp);
  const [categories, setCategories] = useState<RecordRow[]>(initialCategories);
  const [tours, setTours] = useState<RecordRow[]>(initialTours);
  const [parks, setParks] = useState<RecordRow[]>(initialParks);
  const [places, setPlaces] = useState<RecordRow[]>(initialPlaces);
  const [stays, setStays] = useState<RecordRow[]>(initialStays);
  const hasServerLists = initialCategories.length > 0 || initialTours.length > 0;
  const sectionsStillLoading =
    (showParksOnCountryPages() && initialParks.length === 0) ||
    (showExploreOnCountryPages() && initialPlaces.length === 0) ||
    (showStaysOnCountryPages() && initialStays.length === 0);
  const router = useRouter();
  const [ready, setReady] = useState(hasServerLists);

  useEffect(() => {
    setCountry((current) => (current?.id && !countryProp?.id ? current : countryProp));
    if (initialCategories.length) setCategories(initialCategories);
    if (initialTours.length) setTours(initialTours);
    if (initialParks.length) setParks(initialParks);
    if (initialPlaces.length) setPlaces(initialPlaces);
    if (initialStays.length) setStays(initialStays);
  }, [countryProp, initialCategories, initialTours, initialParks, initialPlaces, initialStays]);

  useEffect(() => {
    const warm = () => {
      try {
        for (const category of categories.slice(0, 8)) {
          const href = countryCategoryPath(slug, category);
          if (href) router.prefetch(href);
        }
        for (const tour of tours.slice(0, 6)) {
          const tourSlug = publicRecordSlug(tour);
          if (tourSlug) router.prefetch(`/tours/${tourSlug}`);
        }
      } catch {
        /* prefetch is optional */
      }
    };
    const idle = window.requestIdleCallback?.(warm, { timeout: 1500 });
    if (idle == null) {
      const timer = window.setTimeout(warm, 400);
      return () => window.clearTimeout(timer);
    }
    return () => window.cancelIdleCallback?.(idle);
  }, [categories, tours, slug, router]);

  useCmsPageReload(async () => {
    try {
      const body = await fetchJsonSafe<{
        country?: RecordRow | null;
        categories?: RecordRow[];
        tours?: RecordRow[];
        parks?: RecordRow[];
        places?: RecordRow[];
        stays?: RecordRow[];
      }>(`/api/public/country-page?slug=${encodeURIComponent(slug)}`);
      if (!body) return;
      if (body.country && (body.country.id || !isCountryPageShellCountry(body.country))) {
        setCountry(body.country);
      }
      if (Array.isArray(body.categories) && body.categories.length) {
        setCategories(body.categories);
      }
      if (body.tours?.length) setTours(body.tours);
      if (showParksOnCountryPages() && body.parks?.length) setParks(body.parks);
      if (showExploreOnCountryPages() && body.places?.length) setPlaces(body.places);
      if (showStaysOnCountryPages() && body.stays?.length) setStays(body.stays);
    } catch (error) {
      console.error('[Country page] Live refresh failed:', error);
    } finally {
      setReady(true);
    }
  }, hasServerLists && !sectionsStillLoading, [slug]);

  const extras = parseCmsPageExtras(country, slug);
  const title = publicCountryLabel(country, slug);
  const adminHeadline = pickString(country || {}, ['tagline', 'headline']);
  const bannerTitle =
    String(heroTitle || '').trim() ||
    (slug === 'uganda' ? 'Uganda Safari Tours' : countryHeroTitle(slug, title));
  const heroSubtitle = adminHeadline && adminHeadline.toLowerCase() !== bannerTitle.toLowerCase() ? adminHeadline : '';
  const faqs = limitFaqs(extras.faqs, bestFaqsFor('country', { countrySlug: slug, countryName: title }));
  const visitTime = bestTimeToVisit(slug, title, extras.best_time_to_visit);
  const published = useEnsurePublishedAt('countries', country, extras.published_at);

  const descriptionHtml = resolveCountryDescriptionHtml(slug, country);
  const summaryHtml = toProseHtml(extras.excerpt) || toProseHtml(country ? visibleRecordHtml(country, ['summary']) : '');
  const summaryIsDistinct =
    Boolean(summaryHtml) &&
    summaryHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() !==
      descriptionHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  const categoryItems = useMemo(() => {
    try {
      return (categories ?? [])
        .filter((category) => category && (getRecordTitle(category) || category.slug))
        .map((category, index) => (
          <SafariCategoryCard
            key={String(category?.id ?? categoryPublicSlug(category) ?? index)}
            category={category}
            titleOnly
            href={countryCategoryPath(slug, category) || `/${slug}-safaris/${categoryPublicSlug(category)}`}
            image={resolveCountryCategoryCardImage(category, { countrySlug: slug, tours })}
          />
        ));
    } catch (error) {
      console.error('[Country page] Category carousel failed:', error);
      return [];
    }
  }, [categories, slug, tours]);

  const parkCards = useMemo(() => {
    const cms = parks ?? [];
    if (slug !== 'uganda') return cms;
    const tokens = ['bwindi', 'mgahinga', 'queen', 'murchison', 'kibale', 'kidepo', 'mburo'];
    const guides = ugandaParkRecords().filter((guide) => {
      const token = tokens.find((key) => String(guide.slug || '').includes(key));
      if (!token) return true;
      return !cms.some((row) => `${getRecordTitle(row)} ${publicRecordSlug(row)}`.toLowerCase().includes(token));
    });
    return [...cms, ...guides];
  }, [parks, slug]);

  return (
    <>
      <PageHero
        title={bannerTitle}
        subtitle={heroSubtitle || undefined}
        image={countryHeroImage(slug, country) || heroImage || undefined}
        variant="country"
        bestTime={visitTime}
        country={title}
        published={published || undefined}
      />

      <section className="bg-[#f3f3f3] px-4 py-12">
        <div className="mx-auto max-w-[1200px]">
          <div className="text-center">
            <h2 className="font-serif text-[28px] font-medium italic text-[#343434] md:text-[32px]">
              Where you can travel with us in {title}
            </h2>
            <p className="mx-auto mt-2 max-w-3xl text-base leading-6 text-[#222]">
              {COUNTRY_SPECIALISTS_LINE}
            </p>
          </div>
          <div className="mt-8">
            <Carousel
              items={categoryItems}
              centered
              itemWidth={200}
              gap={20}
              autoPlayMs={4500}
              emptyMessage={
                contentReady && ready && categoryItems.length === 0
                  ? 'No safari categories are assigned to this country yet.'
                  : undefined
              }
            />
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-10 md:px-6">
        <div className="w-full">
          {descriptionHtml ? (
            <PublicHtml className="public-prose" html={descriptionHtml} />
          ) : null}
          {summaryIsDistinct ? (
            <PublicHtml className="public-prose mt-8" html={summaryHtml} />
          ) : null}
          <PageFaqList faqs={faqs} tone="light" className="mt-10" />
        </div>
      </section>

      {showParksOnCountryPages() ? (
        <section className="bg-[#f3f3f3] px-4 py-12">
          <div className="mx-auto max-w-[1200px]">
            <CountrySectionHeading>National Parks in {title}</CountrySectionHeading>
            <div className="mt-8">
              <Carousel
                items={parkCards.map((park, index) => {
                  if (!park) return null;
                  const parkSlug = publicRecordSlug(park);
                  return (
                    <PlaceCard
                      key={String(park?.id ?? index)}
                      href={parkSlug ? `/parks/${parkSlug}` : '/parks'}
                      image={getRecordImage(park) || undefined}
                      title={getRecordTitle(park)}
                      location={pickString(park, ['location', 'country'])}
                      description={recordCardBlurb(park)}
                      record={park}
                      cta="View Park"
                    />
                  );
                })}
                itemsPerView={{ sm: 1, md: 2, lg: 4 }}
                instant
                autoPlayMs={5000}
                emptyMessage={
                  contentReady && ready && parkCards.length === 0
                    ? `No national parks are listed for ${title} yet.`
                    : undefined
                }
              />
            </div>
            <div className="mt-8 text-center">
              <Link
                href={`/destinations/${slug}#tour-packages`}
                className="inline-flex rounded-full border-2 border-moss px-8 py-3 text-xs font-semibold uppercase tracking-widest text-moss hover:bg-moss hover:text-white"
              >
                Safari packages
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {showStaysOnCountryPages() ? (
      <section className="bg-white px-4 py-12">
        <div className="mx-auto max-w-[1200px]">
          <CountrySectionHeading>Places to stay in {title}</CountrySectionHeading>
          <div className="mt-8">
            <Carousel
              items={(stays ?? []).map((stay, index) => {
                if (!stay) return null;
                const staySlug = publicRecordSlug(stay);
                return (
                  <PlaceCard
                    key={String(stay?.id ?? index)}
                    href={staySlug ? `/accommodations/${staySlug}` : '/tours'}
                    image={getRecordImage(stay) || undefined}
                    title={getRecordTitle(stay)}
                    location={pickString(stay, ['location', 'country'])}
                    description={recordCardBlurb(stay)}
                    record={stay}
                    cta="View Lodge"
                  />
                );
              })}
              itemsPerView={{ sm: 1, md: 2, lg: 4 }}
              instant
              autoPlayMs={5200}
              emptyMessage={
                contentReady && ready && (stays?.length ?? 0) === 0
                  ? `No lodges are listed for ${title} yet.`
                  : undefined
              }
            />
          </div>
        </div>
      </section>
      ) : null}

      {showExploreOnCountryPages() ? (
        <section className="bg-[#f3f3f3] px-4 py-12">
          <div className="mx-auto max-w-[1200px]">
            <CountrySectionHeading>Explore {title}</CountrySectionHeading>
            <div className="mt-8">
              <Carousel
                items={(places ?? [])?.map?.((place, index) => {
                  if (!place) return null;
                  const placeSlug = publicRecordSlug(place);
                  const href = placeSlug ? countryPlacePath(slug, place) : '/explore';
                  return (
                    <PlaceCard
                      key={String(place?.id ?? index)}
                      href={href}
                      image={getRecordImage(place) || undefined}
                      title={getRecordTitle(place)}
                      location={pickString(place, ['location', 'country'])}
                      description={recordCardBlurb(place)}
                      record={place}
                      cta="Explore"
                    />
                  );
                })}
                itemsPerView={{ sm: 1, md: 2, lg: 4 }}
                instant
                autoPlayMs={5400}
                emptyMessage={
                  contentReady && ready && (places?.length ?? 0) === 0
                    ? `No extra places are listed for ${title} yet.`
                    : undefined
                }
              />
            </div>
            <div className="mt-8 text-center">
              <Link
                href={`/tours?destination=${encodeURIComponent(slug)}`}
                prefetch
                className="inline-flex rounded-full border-2 border-moss px-8 py-3 text-xs font-semibold uppercase tracking-widest text-moss hover:bg-moss hover:text-white"
              >
                Other Places
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <section id="tour-packages" className="bg-[#f3f6f5]">
        <AmazingSafaris
          tours={tours}
          title={`Explore These Amazing Safaris in ${title}`}
          emptyMessage={
            tours.length === 0 ? 'No safari packages are listed for this country yet.' : undefined
          }
        />
      </section>
    </>
  );
}
