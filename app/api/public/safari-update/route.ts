import { CMS_PUBLIC_HTTP_CACHE_CONTROL, CMS_PUBLIC_REVALIDATE_SECONDS } from '@/lib/cms-public-cache';
import { loadSafariUpdateArticle } from '@/lib/load-public';
import { normalizeSlug } from '@/lib/country-utils';
import { NextResponse } from 'next/server';

export const revalidate = CMS_PUBLIC_REVALIDATE_SECONDS;
export const runtime = 'nodejs';
export const maxDuration = 30;

/** Hydrates the full saved post (body and blocks). Related tours load on the client. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = normalizeSlug(url.searchParams.get('slug') || '');
  if (!slug) {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
  }
  const post = await loadSafariUpdateArticle(slug);
  if (!post) {
    return NextResponse.json({ error: 'Not found', post: null, related: [], tours: [] }, { status: 404 });
  }
  return NextResponse.json(
    { post, related: [], tours: [] },
    {
      headers: {
        'Cache-Control': CMS_PUBLIC_HTTP_CACHE_CONTROL,
      },
    }
  );
}