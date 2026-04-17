import { redirect } from 'next/navigation';

export default async function AdminTourOptionEditPage({
  params,
}: {
  params: Promise<{ id: string; optionId: string }>;
}) {
  const { id, optionId } = await params;
  const superAdminBaseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3002';
  redirect(`${superAdminBaseUrl}/tours/${id}?section=options&optionId=${optionId}`);
}
