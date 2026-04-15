import { redirect } from 'next/navigation';

export default function AuditRootRedirect() {
  redirect('/governance/audit');
}
