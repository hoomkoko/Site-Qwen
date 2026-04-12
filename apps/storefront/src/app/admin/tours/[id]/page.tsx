import { redirect } from 'next/navigation';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminTourPage({ params }: Props) {
  const { id } = await params;
  const superAdminBaseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3002';
  redirect(`${superAdminBaseUrl}/catalog/tours/${id}`);
}
