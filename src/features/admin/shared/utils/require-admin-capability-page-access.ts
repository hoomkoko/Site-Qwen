import { redirect } from 'next/navigation';

import {
  type AdminCapability,
  hasAdminCapability,
} from '@/features/admin/shared/utils/permissions';
import { requireAdminPageAccess } from '@/features/admin/shared/utils/require-admin-page-access';

export async function requireAdminCapabilityPageAccess(capability: AdminCapability) {
  const user = await requireAdminPageAccess();

  if (!hasAdminCapability(user.role, capability)) {
    redirect('/admin');
  }

  return user;
}
