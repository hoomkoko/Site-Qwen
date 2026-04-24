import { redirect } from 'next/navigation';
import { type AdminCapability, hasAdminAccess, hasAdminCapability } from '@sealand/auth';

import { getCurrentUser, type SafeUser } from '@/lib/auth';

export async function requireControlPlanePageAccess(): Promise<SafeUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (!hasAdminAccess(user.role)) {
    redirect('/');
  }

  return user;
}

export async function requireControlPlaneCapabilityPageAccess(capability: AdminCapability) {
  const user = await requireControlPlanePageAccess();

  if (!hasAdminCapability(user.role, capability)) {
    redirect('/');
  }

  return user;
}
