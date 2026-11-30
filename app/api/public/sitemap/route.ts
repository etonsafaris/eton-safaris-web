import buildSitemap from '@/app/sitemap';
import { coreSitemapEntries, sitemapEntriesToXml } from '@/lib/sitemap-core';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const maxDuration = 60;
export const runtime = 'nodejs';

/**
 * Full public sitemap for Google and Bing.
 * Falls back to the core URL list if the catalog read fails.
 */
export async function GET() {
  try {
    const entries = await buildSitemap();
    const body = sitemapEntriesToXml(entries?.length ? entries : coreSitemapEntries());
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('[sitemap-api] unexpected failure:', error);
    const fallback = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://www.etonsafaris.com/</loc><priority>1.0</priority></url>
  <url><loc>https://www.etonsafaris.com/destinations</loc><priority>0.9</priority></url>
  <url><loc>https://www.etonsafaris.com/tours</loc><priority>0.9</priority></url>
  <url><loc>https://www.etonsafaris.com/contact</loc><priority>0.8</priority></url>
</urlset>
`;
    return new NextResponse(fallback, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      },
    });
  }
}
