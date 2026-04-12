import { redirect } from 'next/navigation';

export default function AdminHomepagePage() {
  const superAdminBaseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3002';
  redirect(`${superAdminBaseUrl}/merchandising/homepage`);
}
