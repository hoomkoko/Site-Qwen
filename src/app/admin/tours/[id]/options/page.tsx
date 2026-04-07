import TourOptionsPageClient from '@/features/admin/tour-options/components/TourOptionsPageClient';

export default async function AdminTourOptionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <TourOptionsPageClient tourId={id} />;
}
