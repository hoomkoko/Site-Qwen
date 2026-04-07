'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Copy, Download, Mail, Users } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useNewsletterQuery } from '@/features/admin/newsletter/queries';
import { newsletterApi, type NewsletterListResponse } from '@/lib/api-client';

type SubscriberRow = NewsletterListResponse['subscribers'][number];

function emailDomain(email: string) {
  return email.split('@')[1] || 'unknown';
}

export default function NewsletterPageClient() {
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recencyFilter, setRecencyFilter] = useState<'all' | '30d' | '90d'>('all');
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const newsletterQuery = useNewsletterQuery(page);
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshNewsletter = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.newsletter.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const subscribers = useMemo(
    () => newsletterQuery.data?.subscribers ?? [],
    [newsletterQuery.data?.subscribers]
  );

  const filteredSubscribers = useMemo(() => {
    const now = Date.now();

    return subscribers.filter((subscriber) => {
      const subscribedAt = new Date(subscriber.subscribedAt).getTime();
      if (recencyFilter === '30d' && now - subscribedAt > 30 * 24 * 60 * 60 * 1000) {
        return false;
      }

      if (recencyFilter === '90d' && now - subscribedAt > 90 * 24 * 60 * 60 * 1000) {
        return false;
      }

      if (!searchQuery) {
        return true;
      }

      return subscriber.email.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [recencyFilter, searchQuery, subscribers]);

  const allSelectedOnPage =
    filteredSubscribers.length > 0 &&
    filteredSubscribers.every((subscriber) => selectedIds.includes(subscriber.id));

  const columns = useMemo<ColumnDef<SubscriberRow>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? filteredSubscribers.map((subscriber) => subscriber.id) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(value) => {
              setSelectedIds((current) =>
                value
                  ? [...current, row.original.id]
                  : current.filter((id) => id !== row.original.id)
              );
            }}
          />
        ),
      },
      {
        header: 'Email',
        accessorKey: 'email',
        cell: ({ row }) => (
          <div className="flex min-w-[16rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">{row.original.email}</span>
            <span className="text-xs text-slate-500">{emailDomain(row.original.email)}</span>
          </div>
        ),
      },
      {
        header: 'Subscribed',
        accessorKey: 'subscribedAt',
        cell: ({ row }) => (
          <span className="text-sm text-slate-500">
            {new Date(row.original.subscribedAt).toLocaleString()}
          </span>
        ),
      },
      {
        header: 'State',
        id: 'state',
        cell: () => <Badge variant="secondary">Subscribed</Badge>,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(row.original.email);
                  toast('Email copied.', 'success');
                } catch {
                  toast('Failed to copy email.', 'error');
                }
              }}
            >
              <Copy data-icon="inline-start" />
              Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                askConfirm(
                  'Unsubscribe email',
                  `Remove ${row.original.email} from the newsletter list?`,
                  async () => {
                    try {
                      await newsletterApi.unsubscribe(row.original.email);
                      toast('Subscriber removed.', 'success');
                      await refreshNewsletter();
                    } catch {
                      toast('Failed to remove subscriber.', 'error');
                    }
                  }
                )
              }
            >
              Unsubscribe
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, askConfirm, filteredSubscribers, refreshNewsletter, selectedIds]
  );

  if (newsletterQuery.isPending) {
    return <AdminLoadingState label="Loading subscribers..." />;
  }

  if (newsletterQuery.error) {
    return (
      <AdminErrorState
        title="Subscribers unavailable"
        message="The newsletter subscriber list could not be loaded."
        onRetry={() => {
          void refreshNewsletter();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Newsletter Subscribers"
          description="Keep the subscriber base clean, export campaign-ready lists, and quickly remove addresses when needed."
          meta={
            <>
              <Badge variant="secondary">
                {newsletterQuery.data?.pagination?.total ?? 0} subscribers
              </Badge>
              <Badge variant="outline">{filteredSubscribers.length} in current view</Badge>
            </>
          }
          actions={
            <Button
              variant="outline"
              onClick={() => {
                exportCSV(
                  'newsletter-subscribers.csv',
                  ['Email', 'Subscribed At'],
                  filteredSubscribers.map((subscriber) => [
                    subscriber.email,
                    new Date(subscriber.subscribedAt).toISOString(),
                  ])
                );
              }}
            >
              <Download data-icon="inline-start" />
              Export CSV
            </Button>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Total subscribers',
              value: newsletterQuery.data?.pagination?.total ?? 0,
              icon: Users,
              hint: 'The complete addressable newsletter audience',
            },
            {
              label: 'Recent signups',
              value: subscribers.filter(
                (subscriber) =>
                  Date.now() - new Date(subscriber.subscribedAt).getTime() <=
                  30 * 24 * 60 * 60 * 1000
              ).length,
              icon: Mail,
              hint: 'Subscribers added in the last 30 days',
            },
          ]}
        />

        <AdminFiltersBar
          trailing={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={recencyFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setRecencyFilter('all')}
              >
                All time
              </Button>
              <Button
                size="sm"
                variant={recencyFilter === '30d' ? 'default' : 'outline'}
                onClick={() => setRecencyFilter('30d')}
              >
                Last 30 days
              </Button>
              <Button
                size="sm"
                variant={recencyFilter === '90d' ? 'default' : 'outline'}
                onClick={() => setRecencyFilter('90d')}
              >
                Last 90 days
              </Button>
            </div>
          }
        />

        <AdminBulkActionsBar
          count={selectedIds.length}
          onClear={() => setSelectedIds([])}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const selectedRows = filteredSubscribers.filter((subscriber) =>
                    selectedIds.includes(subscriber.id)
                  );
                  exportCSV(
                    'selected-subscribers.csv',
                    ['Email', 'Subscribed At'],
                    selectedRows.map((subscriber) => [
                      subscriber.email,
                      new Date(subscriber.subscribedAt).toISOString(),
                    ])
                  );
                }}
              >
                Export selected
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() =>
                  askConfirm(
                    'Unsubscribe selected emails',
                    `Remove ${selectedIds.length} selected subscribers from the list?`,
                    async () => {
                      try {
                        const selectedRows = filteredSubscribers.filter((subscriber) =>
                          selectedIds.includes(subscriber.id)
                        );
                        await Promise.all(
                          selectedRows.map((subscriber) =>
                            newsletterApi.unsubscribe(subscriber.email)
                          )
                        );
                        setSelectedIds([]);
                        toast('Selected subscribers removed.', 'success');
                        await refreshNewsletter();
                      } catch {
                        toast('Failed to remove selected subscribers.', 'error');
                      }
                    }
                  )
                }
              >
                Unsubscribe selected
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredSubscribers}
              emptyMessage="No subscribers match the current filters."
            />
            <PaginationBar
              page={page}
              total={newsletterQuery.data?.pagination?.total ?? 0}
              perPage={50}
              onPageChange={(nextPage) => {
                setSelectedIds([]);
                setPage(nextPage);
              }}
            />
          </CardContent>
        </Card>
      </section>
      {confirmDialog}
    </>
  );
}
