import { redirect } from 'next/navigation';

export default function AdminGalleryPage() {
  const superAdminBaseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || 'http://localhost:3002';
  redirect(`${superAdminBaseUrl}/content-media/library`);
}
