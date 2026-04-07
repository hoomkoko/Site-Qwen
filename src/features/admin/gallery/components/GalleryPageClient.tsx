'use client';

import { useQueryClient } from '@tanstack/react-query';

import GalleryScreen from '@/components/admin/screens/GalleryScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useGalleryQuery } from '@/features/admin/gallery/queries';

export default function GalleryPageClient() {
  const queryClient = useQueryClient();
  const galleryQuery = useGalleryQuery();
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshGallery = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.gallery.all });
  };

  if (galleryQuery.isPending) {
    return <AdminLoadingState label="Loading media..." />;
  }

  if (galleryQuery.error) {
    return (
      <AdminErrorState
        title="Media library unavailable"
        message="The gallery could not be loaded."
        onRetry={() => {
          void refreshGallery();
        }}
      />
    );
  }

  return (
    <>
      <GalleryScreen
        gallery={galleryQuery.data?.images ?? []}
        onReload={() => {
          void refreshGallery();
        }}
        askConfirm={(title, message, onConfirm) => askConfirm(title, message, onConfirm)}
      />
      {confirmDialog}
    </>
  );
}
