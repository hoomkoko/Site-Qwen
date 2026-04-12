'use client';

import { useQuery } from '@tanstack/react-query';

import { galleryApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useGalleryQuery() {
  return useQuery({
    queryKey: adminQueryKeys.gallery.list(),
    queryFn: () => galleryApi.list({ limit: '1000', includeDeleted: '1' }),
  });
}
