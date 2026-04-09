import { redirect } from 'next/navigation';

import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';

export default function LegacyAdminAddPostPage() {
  redirect(adminRoutes.newPost());
}
