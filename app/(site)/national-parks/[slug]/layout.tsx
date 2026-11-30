import { publicRecordMetadata } from '@/lib/seo-public';

export { revalidate } from '@/lib/public-page-config';

export function generateMetadata({ params }: { params: { slug: string } }) {
  return publicRecordMetadata('national_park', params.slug, `/national-parks/${params.slug}`, {
    aliases: ['national_parks', 'parks'],
    contentType: 'park',
  });
}

export default function NationalParkDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
