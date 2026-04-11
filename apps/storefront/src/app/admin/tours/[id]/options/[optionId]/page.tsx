import TourOptionEditorPage from '@/features/admin/tour-options/components/TourOptionEditorPage';

export default async function AdminTourOptionEditPage({
  params,
}: {
  params: Promise<{ id: string; optionId: string }>;
}) {
  const { id, optionId } = await params;

  return <TourOptionEditorPage tourId={id} optionId={optionId} />;
}
