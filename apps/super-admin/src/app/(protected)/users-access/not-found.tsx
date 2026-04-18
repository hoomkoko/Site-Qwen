import { PageNotFound } from '@/components/shell/page-not-found';

export default function UsersAccessNotFound() {
  return <PageNotFound surface="User" backHref="/users-access" backLabel="Back to Users & Roles" />;
}
