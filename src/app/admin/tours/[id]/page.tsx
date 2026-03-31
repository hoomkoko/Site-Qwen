import { redirect } from 'next/navigation';

type Props = { params: Promise<{ id: string }> };

export default async function AdminTourPage({ params }: Props) {
  const { id } = await params;
  redirect(`/admin/add-tour?id=${id}`);
}
