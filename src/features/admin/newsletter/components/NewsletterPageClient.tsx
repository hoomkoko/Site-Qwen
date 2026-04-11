'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Copy, Download, Mail, Users } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminErrorState,
  AdminListScaffold,
  AdminLoadingState,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useNewsletterQuery } from '@/features/admin/newsletter/queries';
import { adminApi, type NewsletterSubscriber } from '@/lib/api-client';

const NEWSLETTER_FILTER_DEFAULTS = {
  recency: 'all',
};

type SubscriberRow = NewsletterSubscriber;

function emailDomain(email: string) {
  return email.split('@')[1] || 'unknown';
}

export default function NewsletterPageClient() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const { filters, page, setPage, setFilters } = useAdminUrlState({
    defaults: NEWSLETTER_FILTER_DEFAULTS,
  });
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const newsletterParams = useMemo(() => {
    const params: Record<string, string> = {
      limit: '50',
      page: String(page),
      recency: filters.recency,
    };

    if (searchQuery) {
      params.q = searchQuery;
    }

    return params;
  }, [filters.recency, page, searchQuery]);
  const newsletterQuery = useNewsletterQuery(newsletterParams);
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

  const filteredSubscribers = subscribers;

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
            <span className="text-xs text-slate-500">
              {(row.original.domain || emailDomain(row.original.email)).toLowerCase()}
            </span>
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
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{row.original.state || 'subscribed'}</Badge>
            {row.original.source ? <Badge variant="outline">{row.original.source}</Badge> : null}
            {row.original.segment ? <Badge variant="outline">{row.original.segment}</Badge> : null}
          </div>
        ),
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
                      await adminApi.updateNewsletter({
                        ids: [row.original.id],
                        action: 'unsubscribe',
                      });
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
      <AdminListScaffold
        eyebrow="Audience"
        title="Newsletter Subscribers"
        description="Keep the subscriber base clean, export campaign-ready lists, and quickly remove addresses when needed."
        meta={
          <>
            <Badge variant="secondary">
              {newsletterQuery.data?.counts?.total ?? 0} subscribers
            </Badge>
            <Badge variant="outline">{filteredSubscribers.length} in current view</Badge>
            <Badge variant="outline">
              {newsletterQuery.data?.counts?.suppressed ?? 0} suppressed historically
            </Badge>
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportCSV(
                'newsletter-subscribers.csv',
                ['Email', 'Subscribed At', 'Source', 'Segment'],
                filteredSubscribers.map((subscriber) => [
                  subscriber.email,
                  new Date(subscriber.subscribedAt).toISOString(),
                  subscriber.source || '',
                  subscriber.segment || '',
                ])
              );
            }}
          >
            <Download data-icon="inline-start" />
            Export CSV
          </Button>
        }
        stats={
          <AdminStatsStrip
            items={[
              {
                label: 'Total subscribers',
                value: newsletterQuery.data?.counts?.total ?? 0,
                icon: Users,
                hint: 'The complete addressable newsletter audience',
              },
              {
                label: 'Recent signups',
                value: newsletterQuery.data?.counts?.recent30Days ?? 0,
                icon: Mail,
                hint: 'Subscribers added in the last 30 days',
              },
              {
                label: 'Suppressed',
                value: newsletterQuery.data?.counts?.suppressed ?? 0,
                icon: Mail,
                hint: 'Historical removals recorded in the admin audit trail',
              },
            ]}
          />
        }
        savedViews={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={filters.recency === 'all' ? 'default' : 'outline'}
              onClick={() => setFilters({ recency: 'all' })}
            >
              All time
            </Button>
            <Button
              size="sm"
              variant={filters.recency === '30d' ? 'default' : 'outline'}
              onClick={() => setFilters({ recency: '30d' })}
            >
              Last 30 days
            </Button>
            <Button
              size="sm"
              variant={filters.recency === '90d' ? 'default' : 'outline'}
              onClick={() => setFilters({ recency: '90d' })}
            >
              Last 90 days
            </Button>
          </div>
        }
        bulkActions={
          <AdminBulkActionsBar
            count={selectedIds.length}
            label={`${selectedIds.length} subscriber${selectedIds.length === 1 ? '' : 's'} selected`}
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
                      ['Email', 'Subscribed At', 'Source', 'Segment'],
                      selectedRows.map((subscriber) => [
                        subscriber.email,
                        new Date(subscriber.subscribedAt).toISOString(),
                        subscriber.source || '',
                        subscriber.segment || '',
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
                          await adminApi.updateNewsletter({
                            ids: selectedIds,
                            action: 'unsubscribe',
                          });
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
        }
        table={
          <Card className="admin-panel-card">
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
        }
      >
        <Card className="admin-panel-card">
          <CardContent className="flex flex-wrap gap-2 p-4">
            {(newsletterQuery.data?.topDomains ?? []).slice(0, 8).map((domain) => (
              <Badge key={domain.domain} variant="outline">
                {domain.domain} - {domain.count}
              </Badge>
            ))}
            {(newsletterQuery.data?.topDomains ?? []).length === 0 ? (
              <span className="text-sm text-slate-500">No domain breakdown available yet.</span>
            ) : null}
          </CardContent>
        </Card>
      </AdminListScaffold>
      {confirmDialog}
    </>
  );
}
