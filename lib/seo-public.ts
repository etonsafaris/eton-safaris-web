import type { Metadata } from 'next';
import { SITE, SITE_LOGO } from '@/lib/collections';
import { publicCanonicalUrl } from '@/lib/seo-canonical';
import { countryHeroImage } from '@/lib/country-heroes';
import { fetchRecordByPublicSlug, getRecordImage, getRecordTitle, pickNumber, pickString } from '@/lib/data';
import { isDeployableImageUrl } from '@/lib/public-image';
import {
  buildDefaultJsonLd,
  seoValuesFromRecord,
  type SeoContentType,
  type SeoSchemaType,
  type SeoValues,
} from '@/lib/seo';
import {
  indexableContentKindForTable,
  shouldIndexPublicRecord,
  type IndexableContentKind,
} from '@/lib/public-indexing';
import { parseCmsPageExtras } from '@/lib/cms-page-model';
import { clampPublicTitle } from '@/lib/public-title';
import { readableTourName } from '@/lib/itinerary-day-copy';
import { rethrowDynamicServerError } from '@/lib/safe-public-load';
import { landingConversionCopy } from '@/lib/landing-page-copy';
import { mergeFaqs } from '@/lib/default-faqs';
import type { RecordRow } from '@/lib/types';

function isStuffedTourLabel(input: string): boolean {
  return /\b(focus|guided\s+time|prices?|across)\b/i.test(input || '');
}

function isWeakPublicDescription(text: string): boolean {
  const value = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (value.length < 40) return true;
  const lower = value.toLowerCase();
  if (/premier (expedition company|tours and travel)/.test(lower)) return true;
  if (lower.includes('tailor-made luxury expeditions')) return true;
  if (lower.includes('curating immersive gorilla')) return true;
  return false;
}

function polishPublicDescription(primary: string, fallback: string): string {
  const backup = String(fallback || '').replace(/\s+/g, ' ').trim();
  const candidate = !isWeakPublicDescription(primary) ? String(primary || '') : backup || String(primary || '');
  const value = candidate.replace(/\s+/g, ' ').trim();
  if (value.length <= 155) return value;
  const cut = value.slice(0, 152).replace(/\s+\S*$/, '').trim();
  return cut.endsWith('…') ? cut : `${cut}…`;
}

function publicHeading(input: string): string {
  const text = String(input || '').replace(/\s+/g, ' ').trim();
  if (!text) return text;
  const base = isStuffedTourLabel(text) ? readableTourName(text) : text;
  if (/[A-Z]/.test(base)) return base;
  return base.replace(/\b[a-z]/g, (char) => char.toUpperCase());
}

function tourMetaDescription(record: RecordRow): string {
  const heading = publicHeading(getRecordTitle(record));
  const country = pickString(record, ['country']);
  const days = pickNumber(record, ['duration_days', 'days', 'duration']);
  const dayLabel = days > 0 ? `${days}-day ` : '';
  let text = `${dayLabel}${heading} with Eton Safaris${country ? ` in ${country}` : ''}. Lodges, transfers, and the day's activities are set around your travel dates.`;
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > 155) text = `${text.slice(0, 152).replace(/\s+\S*$/, '').trim()}…`;
  return text;
}

function absoluteUrl(path: string) {
  return publicCanonicalUrl(path);
}

function pathnameOf(url: string) {
  try {
    return new URL(url).pathname.replace(/\/$/, '') || '/';
  } catch {
    return publicCanonicalUrl(url).replace(SITE.url.replace(/\/$/, ''), '') || '/';
  }
}

function isPrivateSeoPath(path: string) {
  return /\/(admin|login|payment|verify|landing|quote|invite|dashboard|agents)(\/|$)/i.test(path);
}

function safeCanonical(values: SeoValues, path: string) {
  const pageUrl = absoluteUrl(path);
  const raw = (values.canonical_url || '').trim();
  if (!raw) return pageUrl;
  try {
    const resolved = /^https?:\/\//i.test(raw)
      ? new URL(raw).toString()
      : raw.startsWith('/')
        ? absoluteUrl(raw)
        : pageUrl;
    const samePath = pathnameOf(resolved) === pathnameOf(pageUrl) ? resolved : pageUrl;
    return samePath.replace(/:\/\/etonsafaris\.com/i, '://www.etonsafaris.com');
  } catch {
    return pageUrl;
  }
}

function safeImageUrl(image?: string) {
  if (!isDeployableImageUrl(image)) return undefined;
  return image.replace(/^http:\/\//i, 'https://');
}

export function metadataFromSeo(
  values: SeoValues,
  options: {
    title?: string;
    description?: string;
    path: string;
    image?: string;
  }
): Metadata {
  const rawTitle = values.seo_title || options.title || SITE.name;
  const title = clampPublicTitle(publicHeading(rawTitle));
  const description = polishPublicDescription(
    values.meta_description,
    options.description || SITE.about.slice(0, 155)
  );
  const image = safeImageUrl(values.social_image_url || options.image || SITE_LOGO);
  const canonical = safeCanonical(values, options.path);
  const ogTitle = clampPublicTitle(values.og_title || title);
  const ogDescription = polishPublicDescription(values.og_description, description);
  const privatePath = isPrivateSeoPath(options.path);
  const index = !privatePath && values.robots_index !== false;
  const follow = !privatePath && values.robots_follow !== false;

  return {
    title: {
      absolute: title,
    },
    description,
    robots: {
      index,
      follow,
      nosnippet: values.robots_advanced.includes('nosnippet') || undefined,
      noimageindex: values.robots_advanced.includes('noimageindex') || undefined,
    },
    alternates: {
      canonical,
      languages: {
        'x-default': canonical,
      },
    },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      images: image ? [{ url: image }] : undefined,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: image ? [image] : undefined,
    },
  };
}

export async function findPublicRecord(table: string, slug: string, aliases: string[] = []) {
  const { skipStaticGenerationDuringBuild } = await import('@/lib/build-phase');
  if (skipStaticGenerationDuringBuild()) return null;
  return (await fetchRecordByPublicSlug(table, slug, aliases).catch(() => null)) || null;
}

/** Google uses this name above the result. Never leave the bare domain as the site name. */
function preferBrandSiteName(data: unknown): unknown {
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const record = node as Record<string, unknown>;
    const type = record['@type'];
    const types = (Array.isArray(type) ? type : [type]).map((item) => String(item || ''));
    if (types.includes('WebSite')) {
      record.name = SITE.name;
      record.alternateName = ['etonsafaris.com', 'www.etonsafaris.com'];
      record.url = `${SITE.url.replace(/\/$/, '')}/`;
    } else if (
      (types.includes('Organization') || types.includes('TravelAgency')) &&
      typeof record.name === 'string' &&
      /etonsafaris\.com/i.test(record.name)
    ) {
      record.name = SITE.name;
    }
    if (record['@graph']) visit(record['@graph']);
  };
  visit(data);
  return data;
}

export function jsonLdFromRecord(
  record: RecordRow | Record<string, unknown> | null,
  options: {
    path: string;
    fallbackTitle?: string;
    schemaHint?: SeoSchemaType;
  }
) {
  if (!record) {
    if (!options.fallbackTitle) return null;
    return buildDefaultJsonLd(seoValuesFromRecord({}), {
      title: options.fallbackTitle,
      description: '',
      url: absoluteUrl(options.path),
      siteName: SITE.name,
      siteUrl: SITE.url,
    });
  }
  const values = seoValuesFromRecord(record as Record<string, unknown>);
  if (options.schemaHint && (values.schema_type === 'WebPage' || !values.schema_type)) {
    values.schema_type = options.schemaHint;
  }
  if (options.schemaHint === 'TouristDestination' || options.path.endsWith('-safaris')) {
    values.schema_type = 'TouristDestination';
  }
  if (options.path.includes('about')) {
    values.schema_type = 'AboutPage';
  }
  const title = values.seo_title || options.fallbackTitle || getRecordTitle(record as RecordRow);
  const extras = parseCmsPageExtras(record as RecordRow, options.path);
  const pathSlug = options.path.replace(/^\/destinations\//, '').split('/')[0];
  const countryName = getRecordTitle(record as RecordRow);
  const description =
    values.meta_description ||
    extras.excerpt ||
    pickString(record as RecordRow, ['excerpt', 'description', 'content']).replace(/<[^>]+>/g, ' ').trim();
  const faqs =
    options.schemaHint === 'TouristDestination'
      ? mergeFaqs(extras.faqs, landingConversionCopy(pathSlug, countryName).faqs)
      : extras.faqs.length > 0
        ? extras.faqs
        : undefined;
  const custom = values.seo_schema.trim();
  if (custom) {
    try {
      return preferBrandSiteName(JSON.parse(custom));
    } catch {
      // fall through to generated graph
    }
  }
  const graph = buildDefaultJsonLd(values, {
    title,
    description: description.slice(0, 220),
    url: values.canonical_url || absoluteUrl(options.path),
    image:
      values.social_image_url ||
      (options.schemaHint === 'TouristDestination'
        ? countryHeroImage(pathSlug, record as RecordRow)
        : getRecordImage(record as RecordRow)) ||
      SITE_LOGO,
    siteName: SITE.name,
    siteUrl: SITE.url,
    dateModified: extras.published_at || undefined,
    faqs,
  });
  return graph;
}

function resolveIndexableKind(table: string, contentType?: SeoContentType): IndexableContentKind | null {
  if (contentType === 'tour') return 'tour';
  if (contentType === 'park') return 'park';
  if (contentType === 'stay') return 'stay';
  if (contentType === 'place') return 'place';
  if (contentType === 'article') return 'article';
  if (contentType === 'category') return 'category';
  if (contentType === 'country') return 'country';
  if (contentType === 'page') return 'page';
  return indexableContentKindForTable(table);
}

export { publicCanonicalUrl, normalizePublicPath } from '@/lib/seo-canonical';

function stayParkLabel(record: RecordRow): string {
  return (
    pickString(record, ['national_park_name', 'national_park', 'park_name', 'park']) ||
    pickString(record, ['location']) ||
    ''
  ).trim();
}

export async function publicRecordMetadata(
  table: string,
  slug: string,
  path: string,
  options: { aliases?: string[]; contentType?: SeoContentType } = {}
): Promise<Metadata> {
  try {
    const record = await findPublicRecord(table, slug, options.aliases || []);
    if (!record) {
      return metadataFromSeo(seoValuesFromRecord({}), {
        title: `${slug.replace(/-/g, ' ')} | ${SITE.name}`,
        description: SITE.about.slice(0, 160),
        path,
      });
    }
    const values = seoValuesFromRecord(record as Record<string, unknown>);
    const kind = resolveIndexableKind(table, options.contentType);
    if (kind) {
      const indexable = shouldIndexPublicRecord(record as RecordRow, kind);
      values.robots_index = indexable;
      if (indexable) values.robots_follow = true;
    }
    const baseTitle = publicHeading(values.seo_title || getRecordTitle(record));
    const parkName = table === 'accommodations' ? stayParkLabel(record as RecordRow) : '';
    const title =
      parkName && !baseTitle.toLowerCase().includes(parkName.toLowerCase()) ? `${baseTitle} | ${parkName}` : baseTitle;
    const plain =
      values.meta_description ||
      pickString(record, ['excerpt', 'description', 'content']).replace(/<[^>]+>/g, ' ').trim();
    if (isWeakPublicDescription(values.meta_description)) values.meta_description = '';
    if (isWeakPublicDescription(values.og_description)) values.og_description = '';
    if (isStuffedTourLabel(values.seo_title)) values.seo_title = publicHeading(values.seo_title);
    const country = pickString(record, ['country']);
    const composed =
      options.contentType === 'tour'
        ? tourMetaDescription(record as RecordRow)
        : [plain, parkName ? `Near ${parkName}` : '', country ? `in ${country}` : ''].filter(Boolean).join(' · ');
    const description = isWeakPublicDescription(plain) ? composed : plain;
    return metadataFromSeo(values, {
      title,
      description,
      path,
      image:
        (table === 'countries' ? countryHeroImage(slug, record) : getRecordImage(record)) || undefined,
    });
  } catch (error) {
    rethrowDynamicServerError(error);
    return metadataFromSeo(seoValuesFromRecord({}), {
      title: SITE.name,
      description: SITE.about.slice(0, 160),
      path,
    });
  }
}
