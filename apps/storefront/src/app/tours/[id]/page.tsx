import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import TourDetailClient from './TourDetailClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: {
      title: true,
      description: true,
      mainImage: true,
      price: true,
      currency: true,
      rating: true,
      reviewCount: true,
      slug: true,
      id: true,
    },
  });

  if (!tour) return { title: 'Tour Not Found | SeaLand Trip' };

  const desc = tour.description?.slice(0, 160) ?? '';
  const url = `https://sealandtrip.com/tours/${tour.slug || tour.id}`;

  return {
    title: `${tour.title} | SeaLand Trip`,
    description: desc,
    openGraph: {
      title: tour.title,
      description: desc,
      images: tour.mainImage ? [{ url: tour.mainImage }] : [],
      type: 'website',
      url,
    },
    alternates: { canonical: url },
  };
}

export default async function TourPage({ params }: Props) {
  const { id } = await params;
  const tour = await prisma.tour.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: {
      title: true,
      description: true,
      mainImage: true,
      price: true,
      currency: true,
      rating: true,
      reviewCount: true,
      slug: true,
      id: true,
    },
  });

  const jsonLd = tour
    ? {
        '@context': 'https://schema.org',
        '@type': 'TouristAttraction',
        name: tour.title,
        description: tour.description ?? '',
        image: tour.mainImage ?? '',
        url: `https://sealandtrip.com/tours/${tour.slug || tour.id}`,
        offers: {
          '@type': 'Offer',
          price: tour.price,
          priceCurrency: tour.currency,
          availability: 'https://schema.org/InStock',
        },
        ...(tour.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: tour.rating,
                reviewCount: tour.reviewCount,
              },
            }
          : {}),
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <TourDetailClient />
    </>
  );
}
