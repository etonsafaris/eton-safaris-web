'use client';

import Link from 'next/link';
import { Calendar, CalendarRange, Clock, MapPin, Users } from 'lucide-react';
import { formatPublishedDate } from '@/components/public/PostMetaBar';
import PageBreadcrumbs from '@/components/public/PageBreadcrumbs';
import PageFavicon from '@/components/public/PageFavicon';
import { FastCoverImage } from '@/components/public/FastCoverImage';

type ForestItem = {
  label: string;
  value?: string;
};

type PageHeroProps = {
  title: string;
  subtitle?: string;
  image?: string | null;
  showDateBar?: boolean;
  variant?: 'default' | 'park' | 'tour' | 'country' | 'policy' | 'about' | 'update';
  backHref?: string;
  backLabel?: string;
  location?: string;
  duration?: string;
  country?: string;
  groupSize?: string;
  published?: string;
  bestTime?: string;
  metaItems?: ForestItem[];
};

function ForestMetaItem({
  icon: Icon,
  label,
  value,
  accent = false,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
  accent?: boolean;
}) {
  if (!Icon || !value) return null;
  if (!Icon) return null;
  return (
    <div className="flex items-center gap-2">
      <Icon className={`h-4 w-4 shrink-0 md:h-5 md:w-5 ${accent ? 'text-[#7dce6a]' : 'text-sage'}`} />
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[0.14em] text-[#8a5a2b] md:text-[10px]">{label}</p>
        <p className="text-xs font-medium text-[#1c1915] md:text-sm">{value}</p>
      </div>
    </div>
  );
}

export default function PageHero({
  title,
  subtitle,
  image,
  variant = 'default',
  backHref,
  backLabel,
  location,
  duration,
  country,
  groupSize,
  published,
  bestTime,
  metaItems,
}: PageHeroProps) {
  const src = image?.trim() || '';
  const isTour = variant === 'tour';
  const isPark = variant === 'park';
  const isUpdate = variant === 'update';
  const customItems = (metaItems || []).filter((item) => {
    if (!item.label) return false;
    if (isUpdate && /^country$/i.test(item.label)) return false;
    return true;
  });
  const publishedLabel = formatPublishedDate(published);
  const customWithPublished = customItems.some((item) => /^published$/i.test(item.label))
    ? customItems
    : [...customItems, { label: 'Published', value: publishedLabel }];
  const forestMeta = (
    <div className="shrink-0 bg-white text-[#1c1915]">
      <div
        className={`mx-auto max-w-[1200px] px-4 md:px-6 ${
          isTour ? 'flex flex-col gap-2 py-2.5 md:flex-row md:items-center md:justify-between md:gap-6 md:py-2.5' : 'flex flex-col gap-2 py-2 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-8 md:py-3'
        }`}
      >
        <div
          className={`flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 md:gap-8 ${
            isTour ? 'md:justify-end' : ''
          }`}
        >
          {customItems.length > 0 ? (
            customWithPublished.map((item) => (
              <ForestMetaItem
                key={item.label}
                icon={item.label === 'Published' || /time|visit/i.test(item.label) ? Calendar : MapPin}
                label={item.label}
                value={item.label === 'Published' ? formatPublishedDate(item.value) : item.value?.trim() || '—'}
                accent={item.label === 'Published'}
              />
            ))
          ) : isTour ? (
            <>
              <ForestMetaItem icon={Clock} label="Duration" value={duration || '—'} />
              <ForestMetaItem icon={MapPin} label="Country" value={country || '—'} />
              <ForestMetaItem icon={Users} label="Group Size" value={groupSize || 'Flexible'} />
              <ForestMetaItem icon={Calendar} label="Published" value={publishedLabel} accent />
            </>
          ) : isUpdate ? (
            <ForestMetaItem icon={Calendar} label="Published" value={publishedLabel} accent />
          ) : isPark ? (
            <>
              <ForestMetaItem icon={MapPin} label="Location" value={location || '—'} />
              <ForestMetaItem icon={MapPin} label="Country" value={country || '—'} />
              <ForestMetaItem icon={Calendar} label="Published" value={publishedLabel} accent />
            </>
          ) : bestTime ? (
            <>
              <ForestMetaItem icon={CalendarRange} label="Best time to visit" value={bestTime} />
              <ForestMetaItem icon={MapPin} label="Country" value={country || '—'} />
              <ForestMetaItem icon={Calendar} label="Published" value={publishedLabel} accent />
            </>
          ) : (
            <>
              {location ? <ForestMetaItem icon={MapPin} label="Location" value={location} /> : null}
              {country ? <ForestMetaItem icon={MapPin} label="Country" value={country} /> : null}
              <ForestMetaItem icon={Calendar} label="Published" value={publishedLabel} accent />
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageFavicon title={title} />
      <section className="relative min-h-[280px] overflow-hidden bg-[#12352c] md:min-h-[360px]">
        <FastCoverImage src={src} alt={title ?? ''} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c241c]/80 via-[#0c241c]/45 to-[#0c241c]/25" />
        <div className="relative z-10 mx-auto flex min-h-[280px] max-w-6xl flex-col justify-end px-4 py-12 md:min-h-[360px] md:px-6 md:py-16">
          <div className="mb-3 text-white/80 [&_a]:text-white/80 [&_a:hover]:text-white">
            <PageBreadcrumbs currentTitle={title} tone="forest" truncateCurrent={isTour} />
          </div>
          {backHref ? (
            <Link href={backHref} className="mb-3 text-sm text-white/80 hover:text-white">
              ← {backLabel || 'Back'}
            </Link>
          ) : null}
          <h1 className="max-w-4xl font-serif text-4xl font-medium leading-tight text-white md:text-5xl">{title}</h1>
          {subtitle ? <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/90">{subtitle}</p> : null}
        </div>
      </section>
      <div className="border-b border-[#e6e1d8] bg-white">{forestMeta}</div>
    </>
  );
}
