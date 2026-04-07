'use client';

import { useQueryClient } from '@tanstack/react-query';

import LocationsScreen from '@/components/admin/screens/LocationsScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useLocationsQuery } from '@/features/admin/locations/queries';

export default function LocationsPageClient() {
  const queryClient = useQueryClient();
  const locationsQuery = useLocationsQuery();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshLocations = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.locations.all });
  };

  if (locationsQuery.isPending) {
    return <AdminLoadingState label="Loading locations..." />;
  }

  if (locationsQuery.error) {
    return (
      <AdminErrorState
        title="Locations unavailable"
        message="The locations directory could not be loaded."
        onRetry={() => {
          void refreshLocations();
        }}
      />
    );
  }

  return (
    <>
      <LocationsScreen
        locations={
          Array.isArray(locationsQuery.data)
            ? locationsQuery.data
            : (locationsQuery.data?.locations ?? [])
        }
        onReload={() => {
          void refreshLocations();
        }}
        askConfirm={(title, message, onConfirm) => askConfirm(title, message, onConfirm)}
      />
      {confirmDialog}
    </>
  );
}
