'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import ToursScreen from '@/components/admin/screens/ToursScreen';
import { toast } from '@/components/Toast';
import { useCurrency } from '@/context/CurrencyContext';
import { ApiTour, toursApi } from '@/lib/api-client';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useToursQuery } from '@/features/admin/tours/queries';

export default function ToursPageClient() {
  const [page, setPage] = useState(1);
  const searchQuery = useAdminSearchQuery();
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const toursQuery = useToursQuery(page);
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshTours = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

  if (toursQuery.isPending) {
    return <AdminLoadingState label="Loading tours..." />;
  }

  if (toursQuery.error) {
    return (
      <AdminErrorState
        title="Tours unavailable"
        message="The tour inventory could not be loaded."
        onRetry={() => {
          void refreshTours();
        }}
      />
    );
  }

  return (
    <>
      <ToursScreen
        tours={toursQuery.data?.tours ?? []}
        tourPage={page}
        tourTotal={toursQuery.data?.pagination?.total ?? 0}
        searchQuery={searchQuery}
        formatPrice={formatPrice}
        onPageChange={setPage}
        onDelete={(id, title) =>
          askConfirm(
            'Delete Tour',
            `Are you sure you want to delete "${title}"? This action cannot be undone.`,
            async () => {
              try {
                await toursApi.delete(id);
                toast('Tour deleted', 'success');
                await refreshTours();
              } catch {
                toast('Failed to delete tour', 'error');
              }
            }
          )
        }
        onClone={async (id) => {
          try {
            const original = await toursApi.get(id);
            const tour = (
              typeof original === 'object' && original !== null && 'tour' in original
                ? original.tour
                : original
            ) as ApiTour | undefined;

            if (!tour || !tour.id) {
              throw new Error('Tour not found');
            }

            const nextTour = { ...tour } as Record<string, unknown>;
            delete nextTour.id;
            delete nextTour.createdAt;
            delete nextTour.updatedAt;
            delete nextTour.slug;
            await toursApi.create({ ...nextTour, title: `${tour.title} (Copy)` });
            toast('Tour cloned!', 'success');
            await refreshTours();
          } catch {
            toast('Failed to clone tour', 'error');
          }
        }}
        onReload={() => {
          void refreshTours();
        }}
      />
      {confirmDialog}
    </>
  );
}
