import type { MetadataRoute } from 'next';
import { destinationPublicPath } from '@/lib/cms-routes';
import { UGANDA_PARK_GUIDES } from '@/lib/uganda-parks';
import { publicCanonicalUrl } from '@/lib/seo-canonical';
import { seededDestinations } from '@/lib/public-destinations';

export function sitemapEntry(
  path: string,
  lastModified: Date | null = null,
  priority = 0.6,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'weekly'
): MetadataRoute.Sitemap[number] {
  try {
    return {
      url: publicCanonicalUrl(path || '/'),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency,
      priority,
    };
  } catch {
    return {
      url: `https://www.etonsafaris.com${path || '/'}`,
      changeFrequency,
      priority,
    };
  }
}

const SITEMAP_PAGE_SLUGS = ['about-us', 'terms-of-services', 'privacy-policies', 'community', 'contact'] as const;

/** Always-safe core URLs — enough for Google if DB/cache is down. Dates are omitted because these pages are not edited on a shared clock. */
export function coreSitemapEntries(_now = new Date()): MetadataRoute.Sitemap {
  const destinations = seededDestinations();
  return [
    sitemapEntry('', null, 1, 'daily'),
    sitemapEntry('/tours', null, 0.9),
    sitemapEntry('/tours/compare', null, 0.7),
    sitemapEntry('/safari-updates', null, 0.8),
    sitemapEntry('/gallery', null, 0.6),
    sitemapEntry('/contact', null, 0.8),
    sitemapEntry('/request-a-quote', null, 0.9),
    sitemapEntry('/destinations', null, 0.7),
    ...SITEMAP_PAGE_SLUGS.map((slug) => sitemapEntry(`/${slug}`, null, slug === 'about-us' ? 0.9 : 0.8)),
    ...destinations.map((item) =>
      sitemapEntry(destinationPublicPath(item.slug), null, item.slug === 'uganda' ? 0.9 : 0.85)
    ),
    ...UGANDA_PARK_GUIDES.map((park) => sitemapEntry(`/parks/${park.slug}`, null, 0.8)),
  ];
}

export function sitemapEntriesToXml(entries: MetadataRoute.Sitemap): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((item) => {
    const lastmod =
      item.lastModified instanceof Date
        ? item.lastModified.toISOString()
        : item.lastModified
          ? new Date(item.lastModified).toISOString()
          : '';
    return `  <url>
    <loc>${escapeXml(item.url)}</loc>
    ${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${item.changeFrequency || 'weekly'}</changefreq>
    <priority>${item.priority ?? 0.6}</priority>
  </url>`;
  })
  .join('\n')}
</urlset>
`;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
