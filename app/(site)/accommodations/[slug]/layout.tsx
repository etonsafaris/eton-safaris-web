import { publicRecordMetadata } from '@/lib/seo-public';

export { revalidate } from '@/lib/public-page-config';

export function generateMetadata({ params }: { params: { slug: string } }) {
  return publicRecordMetadata('accommodations', params.slug, `/accommodations/${params.slug}`, {
    contentType: 'stay',
  });
}

export default function AccommodationDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
