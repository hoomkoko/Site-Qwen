import TourOptionEditorPage from '@/features/admin/tour-options/components/TourOptionEditorPage';

export default async function AdminTourOptionNewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <TourOptionEditorPage tourId={id} />;
}
