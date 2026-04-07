'use client';

import { useQueryClient } from '@tanstack/react-query';

import DestinationsScreen from '@/components/admin/screens/DestinationsScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useDestinationsPageQueries } from '@/features/admin/destinations/queries';

export default function DestinationsPageClient() {
  const queryClient = useQueryClient();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();
  const { destinationsQuery, toursQuery } = useDestinationsPageQueries();

  const refreshDestinations = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.destinations.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all }),
    ]);
  };

  if (destinationsQuery.isPending || toursQuery.isPending) {
    return <AdminLoadingState label="Loading destinations..." />;
  }

  if (destinationsQuery.error || toursQuery.error) {
    return (
      <AdminErrorState
        title="Destinations unavailable"
        message="The destinations manager could not be loaded."
        onRetry={() => {
          void refreshDestinations();
        }}
      />
    );
  }

  return (
    <>
      <DestinationsScreen
        destinations={destinationsQuery.data?.destinations ?? []}
        tours={toursQuery.data?.tours ?? []}
        onReload={() => {
          void refreshDestinations();
        }}
        askConfirm={(title, message, onConfirm) => askConfirm(title, message, onConfirm)}
      />
      {confirmDialog}
    </>
  );
}
