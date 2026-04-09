import FeatureFlagsPage from '@/features/admin/feature-flags/components/FeatureFlagsPage';
import { requireAdminCapabilityPageAccess } from '@/features/admin/shared/utils/require-admin-capability-page-access';

export default async function AdminFeatureFlagsPage() {
  await requireAdminCapabilityPageAccess('featureFlags:manage');

  return <FeatureFlagsPage />;
}
