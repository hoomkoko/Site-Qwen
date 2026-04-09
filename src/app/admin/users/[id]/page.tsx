import UsersDetailPageClient from '@/features/admin/users/components/UsersDetailPageClient';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminUserDetailPage({ params }: Props) {
  const { id } = await params;
  return <UsersDetailPageClient userId={id} />;
}
