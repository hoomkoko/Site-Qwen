import TourEditorPage from '@/features/admin/tours/components/editor/TourEditorPage';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminTourPage({ params }: Props) {
  const { id } = await params;

  return <TourEditorPage initialTourId={id} />;
}
