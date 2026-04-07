'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import ReviewsScreen from '@/components/admin/screens/ReviewsScreen';
import { toast } from '@/components/Toast';
import { reviewsApi } from '@/lib/api-client';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useReviewsPageQueries } from '@/features/admin/reviews/queries';

export default function ReviewsPageClient() {
  const [page, setPage] = useState(1);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const { reviewsQuery, toursQuery } = useReviewsPageQueries(page);
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshReviews = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.reviews.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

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
      <ReviewsScreen
        reviews={reviewsQuery.data?.reviews ?? []}
        tours={toursQuery.data?.tours ?? []}
        reviewPage={page}
        reviewTotal={reviewsQuery.data?.pagination?.total ?? 0}
        searchQuery={searchQuery}
        onPageChange={setPage}
        onDelete={(id, name) =>
          askConfirm('Delete Review', `Delete this review by ${name}?`, async () => {
            try {
              await reviewsApi.delete(id);
              toast('Review deleted', 'success');
              await refreshReviews();
            } catch {
              toast('Failed to delete review', 'error');
            }
          })
        }
        onReload={() => {
          void refreshReviews();
        }}
      />
      {confirmDialog}
    </>
  );
}
