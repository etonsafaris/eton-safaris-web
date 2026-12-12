import { CMS_PUBLIC_HTTP_CACHE_CONTROL, CMS_PUBLIC_REVALIDATE_SECONDS } from '@/lib/cms-public-cache';
import { loadSafariUpdatesListingResilient } from '@/lib/load-public';
import { NextResponse } from 'next/server';

export const revalidate = CMS_PUBLIC_REVALIDATE_SECONDS;
export const runtime = 'nodejs';
export const maxDuration = 30;

/** Public blog listing for client recovery — same data as /safari-updates SSR. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const limit = Math.min(Math.max(1, Number(url.searchParams.get('limit') || 48)), 200);
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));
  const { posts, total } = await loadSafariUpdatesListingResilient({ limit, offset });
  return NextResponse.json(
    { posts, total },
    {
      headers: {
        'Cache-Control': CMS_PUBLIC_HTTP_CACHE_CONTROL,
      },
    }
  );
}