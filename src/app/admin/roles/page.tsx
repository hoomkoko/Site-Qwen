import RolesPage from '@/features/admin/roles/components/RolesPage';
import { requireAdminCapabilityPageAccess } from '@/features/admin/shared/utils/require-admin-capability-page-access';

export default async function AdminRolesPage() {
  await requireAdminCapabilityPageAccess('roles:manage');

  return <RolesPage />;
}
