import { redirect } from 'next/navigation';

import { getCurrentUser, type SafeUser } from '@/lib/auth';
import { hasAdminAccess } from '@/features/admin/shared/utils/permissions';

export async function requireAdminPageAccess(): Promise<SafeUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (!hasAdminAccess(user.role)) {
    redirect('/');
  }

  return user;
}
