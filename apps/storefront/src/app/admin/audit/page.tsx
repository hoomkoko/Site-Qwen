import { requireAdminCapabilityPageAccess } from '@/features/admin/shared/utils/require-admin-capability-page-access';
import AuditPageClient from '@/features/admin/audit/components/AuditPageClient';

export default async function AdminAuditPage() {
  await requireAdminCapabilityPageAccess('audit:read');
  return <AuditPageClient />;
}
