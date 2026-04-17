import { redirect } from 'next/navigation';

export default function AuditRootRedirect() {
  redirect('/users-access');
}
