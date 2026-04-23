import { redirect } from 'next/navigation';

interface TourOptionsIndexPageProps {
  params: Promise<{ tourId: string }>;
}

export default async function TourOptionsIndexPage({ params }: TourOptionsIndexPageProps) {
  const { tourId } = await params;

  redirect(`/tours/${tourId}?section=options`);
}
