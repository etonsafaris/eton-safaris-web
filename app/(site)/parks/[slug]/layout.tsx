import { publicRecordMetadata } from '@/lib/seo-public';
import { publicCanonicalUrl } from '@/lib/seo-canonical';
import { ugandaParkBySlug } from '@/lib/uganda-parks';

export { revalidate } from '@/lib/public-page-config';

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const guide = ugandaParkBySlug(params.slug);
  const meta = await publicRecordMetadata('national_park', params.slug, `/parks/${params.slug}`, {
    aliases: ['national_parks', 'parks'],
    contentType: 'park',
  });
  if (!guide) return meta;
  const description = typeof meta.description === 'string' ? meta.description : '';
  if (description && !description.startsWith('A premier expedition company')) return meta;
  const canonical = publicCanonicalUrl(`/parks/${guide.slug}`);
  return {
    title: { absolute: `${guide.name} | Eton Safaris` },
    description: guide.meta,
    alternates: { canonical },
    openGraph: { title: guide.name, description: guide.meta, url: canonical },
  };
}

export default function ParkDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
