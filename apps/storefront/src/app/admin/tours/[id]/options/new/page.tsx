import { redirect } from 'next/navigation';

export default async function AdminTourOptionNewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const superAdminBaseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3002';
  redirect(`${superAdminBaseUrl}/tours/${id}?section=options&createOption=1`);
}
