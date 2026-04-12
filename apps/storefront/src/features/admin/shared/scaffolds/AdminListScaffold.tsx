import type { ReactNode } from 'react';

import {
  AdminPageScaffold,
  type AdminPageScaffoldProps,
} from '@/features/admin/shared/scaffolds/AdminPageScaffold';

export interface AdminListScaffoldProps extends Omit<
  AdminPageScaffoldProps,
  'children' | 'contentClassName'
> {
  prelude?: ReactNode;
  stats?: ReactNode;
  savedViews?: ReactNode;
  filters?: ReactNode;
  bulkActions?: ReactNode;
  table: ReactNode;
  pagination?: ReactNode;
  children?: ReactNode;
}

export function AdminListScaffold({
  prelude,
  stats,
  savedViews,
  filters,
  bulkActions,
  table,
  pagination,
  children,
  ...pageProps
}: AdminListScaffoldProps) {
  return (
    <AdminPageScaffold {...pageProps}>
      {prelude}
      {stats}
      {savedViews}
      {filters}
      {bulkActions}
      {table}
      {children}
      {pagination}
    </AdminPageScaffold>
  );
}
