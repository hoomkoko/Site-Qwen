'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download, MessageSquareQuote, Star } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/features/admin/shared/lib/admin-screen-utils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminListScaffold,
  AdminLoadingState,
  AdminStatsStrip,
  AdminDataTable,
} from '@/features/admin/shared/components';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { useAdminUrlState } from '@/features/admin/shared/hooks/use-admin-url-state';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useReviewsPageQueries } from '@/features/admin/reviews/queries';
import { reviewsApi, type AdminReviewRecord, type ApiReview } from '@/lib/api-client';

const REVIEW_FILTER_DEFAULTS = {
  status: 'all',
  tourId: 'all',
  onlyVerified: 'false',
  onlyLowScore: 'false',
};

function statusTone(status?: string | null) {
  switch (status) {
    case 'approved':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'pending':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'rejected':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'hidden':
      return 'border-slate-300 bg-slate-200 text-slate-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

export default function ReviewsPageClient() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const { filters, page, setPage, setFilters } = useAdminUrlState({
    defaults: REVIEW_FILTER_DEFAULTS,
  });
  const reviewParams = useMemo(() => {
    const params: Record<string, string> = {
      limit: '20',
      page: String(page),
    };

    if (filters.status !== 'all') {
      params.status = filters.status;
    }

    if (filters.tourId !== 'all') {
      params.tourId = filters.tourId;
    }

    if (filters.onlyVerified === 'true') {
      params.verified = 'true';
    }

    if (filters.onlyLowScore === 'true') {
      params.lowScore = 'true';
    }

    if (searchQuery) {
      params.q = searchQuery;
    }

    return params;
  }, [
    filters.onlyLowScore,
    filters.onlyVerified,
    filters.status,
    filters.tourId,
    page,
    searchQuery,
  ]);
  const { reviewsQuery, toursQuery } = useReviewsPageQueries(reviewParams);
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshReviews = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.reviews.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const reviews = useMemo(() => reviewsQuery.data?.reviews ?? [], [reviewsQuery.data?.reviews]);
  const tours = useMemo(() => toursQuery.data?.tours ?? [], [toursQuery.data?.tours]);

  const filteredReviews = reviews;
  const repliedCount = filteredReviews.filter((review) => Boolean(review.adminReply)).length;
  const featuredCount = filteredReviews.filter((review) =>
    Boolean((review as ApiReview & { isFeatured?: boolean }).isFeatured)
  ).length;
  const recoveryCount = filteredReviews.filter(
    (review) =>
      (review.rating ?? review.overallRating ?? 0) > 0 &&
      (review.rating ?? review.overallRating ?? 0) <= 3
  ).length;

  const selectedReview = useMemo(
    () => filteredReviews.find((review) => review.id === selectedReviewId) ?? null,
    [filteredReviews, selectedReviewId]
  );

  const allSelectedOnPage =
    filteredReviews.length > 0 &&
    filteredReviews.every((review) => selectedIds.includes(review.id));

  const updateReview = useCallback(
    async (id: string, data: Record<string, unknown>, message: string) => {
      try {
        await reviewsApi.update(id, data);
        toast(message, 'success');
        await refreshReviews();
      } catch {
        toast('Failed to update review.', 'error');
      }
    },
    [refreshReviews]
  );

  const columns = useMemo<ColumnDef<AdminReviewRecord>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? filteredReviews.map((review) => review.id) : []);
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
        header: 'Reviewer',
        accessorKey: 'user',
        cell: ({ row }) => (
          <div className="flex min-w-[12rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">
              {row.original.user?.name || 'Guest'}
            </span>
            <span className="text-xs text-slate-500">
              {row.original.tour?.title || 'Tour review'}
            </span>
          </div>
        ),
      },
      {
        header: 'Rating',
        id: 'rating',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-900">
              {row.original.rating ?? row.original.overallRating ?? 0}/5
            </span>
            <div className="flex flex-wrap gap-2">
              {row.original.verified ? <Badge variant="secondary">Verified</Badge> : null}
              {row.original.sourceLabel ? (
                <Badge variant="outline">{row.original.sourceLabel}</Badge>
              ) : null}
              {(row.original.photoCount ?? row.original.images?.length ?? 0) > 0 ? (
                <Badge variant="outline">
                  {row.original.photoCount ?? row.original.images?.length ?? 0} photos
                </Badge>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge className={statusTone(row.original.status)} variant="outline">
              {row.original.status || row.original.moderationState || 'pending'}
            </Badge>
            {row.original.adminReply ? <Badge variant="outline">Replied</Badge> : null}
          </div>
        ),
      },
      {
        header: 'Published',
        accessorKey: 'createdAt',
        cell: ({ row }) => (
          <span className="text-sm text-slate-500">
            {row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString() : 'N/A'}
          </span>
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
              onClick={() => {
                setReplyDraft('');
                setSelectedReviewId(row.original.id);
              }}
            >
              Open
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateReview(
                  row.original.id,
                  { moderationState: 'approved' },
                  'Review approved.'
                );
              }}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateReview(row.original.id, { moderationState: 'hidden' }, 'Review hidden.');
              }}
            >
              Hide
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void updateReview(
                  row.original.id,
                  {
                    isFeatured: !(row.original as ApiReview & { isFeatured?: boolean }).isFeatured,
                  },
                  'Feature state updated.'
                );
              }}
            >
              Feature
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, filteredReviews, selectedIds, updateReview]
  );

  if (reviewsQuery.isPending || toursQuery.isPending) {
    return <AdminLoadingState label="Loading reviews..." />;
  }

  if (reviewsQuery.error || toursQuery.error) {
    return (
      <AdminErrorState
        title="Reviews unavailable"
        message="The moderation center could not be loaded."
        onRetry={() => {
          void refreshReviews();
        }}
      />
    );
  }

  return (
    <>
      <AdminListScaffold
        eyebrow="Reputation"
        title="Review Moderation"
        description="Moderate public sentiment, surface problem patterns, and respond without leaving the admin workspace."
        meta={
          <>
            <Badge variant="secondary">{reviewsQuery.data?.pagination?.total ?? 0} reviews</Badge>
            <Badge variant="outline">{filteredReviews.length} in current view</Badge>
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportCSV(
                'reviews.csv',
                ['Reviewer', 'Tour', 'Rating', 'Status', 'Verified'],
                filteredReviews.map((review) => [
                  review.user?.name || '',
                  review.tour?.title || '',
                  String(review.rating ?? review.overallRating ?? 0),
                  review.status || '',
                  review.verified ? 'Yes' : 'No',
                ])
              );
            }}
          >
            <Download data-icon="inline-start" />
            Export CSV
          </Button>
        }
        prelude={
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div className="admin-panel-card grid gap-4 p-4 md:grid-cols-3">
              {[
                ['Awaiting reply', String(filteredReviews.length - repliedCount)],
                ['Replied', String(repliedCount)],
                ['Featured', String(featuredCount)],
              ].map(([label, value]) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                    {label}
                  </p>
                  <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
                </div>
              ))}
            </div>
            <div className="admin-panel-card flex flex-col gap-2 p-4">
              <p className="text-sm font-semibold text-slate-900">Service-recovery focus</p>
              <p className="text-sm text-slate-500">
                {recoveryCount} low-score review{recoveryCount === 1 ? '' : 's'} need closer
                moderation or a reply from the team.
              </p>
            </div>
          </div>
        }
        stats={
          <AdminStatsStrip
            items={[
              {
                label: 'Pending',
                value: reviewsQuery.data?.counts?.pending ?? 0,
                icon: MessageSquareQuote,
                hint: 'Reviews waiting for moderation',
              },
              {
                label: 'Low score',
                value: reviewsQuery.data?.counts?.lowScore ?? 0,
                icon: Star,
                hint: 'Potential service-recovery items',
              },
              {
                label: 'Verified',
                value: reviewsQuery.data?.counts?.verified ?? 0,
                icon: Star,
                hint: 'Reviews tied to a verified booking',
              },
            ]}
          />
        }
        filters={
          <AdminFiltersBar
            trailing={
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={filters.onlyVerified === 'true' ? 'default' : 'outline'}
                  onClick={() =>
                    setFilters({ onlyVerified: filters.onlyVerified === 'true' ? 'false' : 'true' })
                  }
                >
                  Verified only
                </Button>
                <Button
                  size="sm"
                  variant={filters.onlyLowScore === 'true' ? 'default' : 'outline'}
                  onClick={() =>
                    setFilters({ onlyLowScore: filters.onlyLowScore === 'true' ? 'false' : 'true' })
                  }
                >
                  Low score
                </Button>
              </div>
            }
          >
            <Select
              value={filters.status}
              onValueChange={(value) => {
                setFilters({ status: value });
              }}
            >
              <SelectTrigger className="w-[11rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select
              value={filters.tourId}
              onValueChange={(value) => {
                setFilters({ tourId: value });
              }}
            >
              <SelectTrigger className="w-[14rem]">
                <SelectValue placeholder="Tour" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All tours</SelectItem>
                  {tours.map((tour) => (
                    <SelectItem key={tour.id} value={tour.id}>
                      {tour.title}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </AdminFiltersBar>
        }
        bulkActions={
          <AdminBulkActionsBar
            count={selectedIds.length}
            onClear={() => setSelectedIds([])}
            actions={
              <>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      await Promise.all(
                        selectedIds.map((id) =>
                          reviewsApi.update(id, { moderationState: 'approved' })
                        )
                      );
                      setSelectedIds([]);
                      toast('Selected reviews approved.', 'success');
                      await refreshReviews();
                    } catch {
                      toast('Failed to approve selected reviews.', 'error');
                    }
                  }}
                >
                  Approve selected
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await Promise.all(
                        selectedIds.map((id) =>
                          reviewsApi.update(id, { moderationState: 'pending' })
                        )
                      );
                      setSelectedIds([]);
                      toast('Selected reviews moved back to pending.', 'success');
                      await refreshReviews();
                    } catch {
                      toast('Failed to update selected reviews.', 'error');
                    }
                  }}
                >
                  Move to pending
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await Promise.all(
                        selectedIds.map((id) =>
                          reviewsApi.update(id, { moderationState: 'rejected' })
                        )
                      );
                      setSelectedIds([]);
                      toast('Selected reviews rejected.', 'success');
                      await refreshReviews();
                    } catch {
                      toast('Failed to reject selected reviews.', 'error');
                    }
                  }}
                >
                  Reject selected
                </Button>
              </>
            }
          />
        }
        table={
          <div className="admin-panel-card overflow-hidden">
            <AdminDataTable
              columns={columns}
              data={filteredReviews}
              emptyMessage="No reviews match the current moderation filters."
            />
            <PaginationBar
              page={page}
              total={reviewsQuery.data?.pagination?.total ?? 0}
              perPage={20}
              onPageChange={(nextPage) => {
                setSelectedIds([]);
                setPage(nextPage);
              }}
            />
          </div>
        }
      />

      <AdminEntityDrawer
        open={Boolean(selectedReview)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedReviewId(null);
          }
        }}
        title={selectedReview ? `${selectedReview.user?.name || 'Guest'} review` : 'Review details'}
        description="Inspect review content, sub-ratings, and reply as admin."
        footer={
          selectedReview ? (
            <div className="flex w-full justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedReviewId(null)}>
                Close
              </Button>
              <Button
                onClick={async () => {
                  await updateReview(
                    selectedReview.id,
                    { adminReply: replyDraft.trim() },
                    'Admin reply saved.'
                  );
                  setReplyDraft('');
                }}
                disabled={!replyDraft.trim()}
              >
                Save reply
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedReview ? (
          <div className="grid gap-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-sm text-slate-700">
                {selectedReview.comment ||
                  selectedReview.content ||
                  'No written feedback provided.'}
              </p>
            </div>

            {selectedReview.categoryRatings ? (
              <div className="grid gap-3 md:grid-cols-2">
                {Object.entries(selectedReview.categoryRatings).map(([category, score]) => (
                  <div key={category} className="rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs tracking-wide text-slate-500 uppercase">{category}</p>
                    <p className="mt-2 font-semibold text-slate-900">{score}/5</p>
                  </div>
                ))}
              </div>
            ) : null}

            {selectedReview.images?.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {selectedReview.images.map((image) => (
                  <div
                    key={image}
                    className="rounded-2xl border border-slate-200 p-3 text-sm text-slate-500"
                  >
                    {image}
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-900" htmlFor="admin-reply">
                Admin reply
              </label>
              <Input
                id="admin-reply"
                value={replyDraft || selectedReview.adminReply || ''}
                onChange={(event) => setReplyDraft(event.target.value)}
                placeholder="Share a concise admin response"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  void updateReview(
                    selectedReview.id,
                    { moderationState: 'approved' },
                    'Review approved.'
                  );
                }}
              >
                Approve
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void updateReview(
                    selectedReview.id,
                    { moderationState: 'pending' },
                    'Review moved to pending.'
                  );
                }}
              >
                Move to pending
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void updateReview(
                    selectedReview.id,
                    { moderationState: 'rejected' },
                    'Review rejected.'
                  );
                }}
              >
                Reject
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void updateReview(
                    selectedReview.id,
                    { moderationState: 'hidden' },
                    'Review hidden.'
                  );
                }}
              >
                Hide
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void updateReview(
                    selectedReview.id,
                    {
                      isFeatured: !(selectedReview as ApiReview & { isFeatured?: boolean })
                        .isFeatured,
                    },
                    'Feature state updated.'
                  );
                }}
              >
                Toggle feature
              </Button>
              <Button
                variant="destructive"
                onClick={() =>
                  askConfirm(
                    'Delete review',
                    `Delete this review by ${selectedReview.user?.name || 'Guest'}?`,
                    async () => {
                      try {
                        await reviewsApi.delete(selectedReview.id);
                        toast('Review deleted.', 'success');
                        setSelectedReviewId(null);
                        await refreshReviews();
                      } catch {
                        toast('Failed to delete review.', 'error');
                      }
                    }
                  )
                }
              >
                Delete
              </Button>
            </div>
          </div>
        ) : null}
      </AdminEntityDrawer>
      {confirmDialog}
    </>
  );
}
