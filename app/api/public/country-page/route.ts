import { CMS_PUBLIC_HTTP_CACHE_CONTROL, CMS_PUBLIC_REVALIDATE_SECONDS } from '@/lib/cms-public-cache';
import { isCountryPageDataSparse } from '@/lib/country-page-fallback';
import { normalizeSlug } from '@/lib/country-utils';
import { loadCountryPageDataResilient } from '@/lib/load-public';
import { NextResponse } from 'next/server';

export const revalidate = CMS_PUBLIC_REVALIDATE_SECONDS;
export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = normalizeSlug(url.searchParams.get('slug') || '');
  if (!slug) {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
  }
  const data = await loadCountryPageDataResilient(slug);
  const sparse = isCountryPageDataSparse(data);
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': sparse ? 'no-store' : CMS_PUBLIC_HTTP_CACHE_CONTROL,
    },
  });
}
