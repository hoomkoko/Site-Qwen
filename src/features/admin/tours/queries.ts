'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export interface TourInventoryFilters {
  page: number;
  status?: string;
  categoryId?: string;
  locationId?: string;
  featured?: string;
  pricingType?: string;
  hasMissingMedia?: boolean;
  hasMissingContent?: boolean;
  missingHighlights?: boolean;
  lowRated?: boolean;
  q?: string;
  sort?: string;
}

export function useToursQuery(filters: TourInventoryFilters) {
  return useQuery({
    queryKey: adminQueryKeys.tours.list({ ...filters }),
    queryFn: () => {
      const params: Record<string, string> = {
        page: String(filters.page),
        limit: '20',
      };

      if (filters.status && filters.status !== 'all') {
        params.status = filters.status;
      }

      if (filters.categoryId && filters.categoryId !== 'all') {
        params.categoryId = filters.categoryId;
      }

      if (filters.locationId && filters.locationId !== 'all') {
        params.locationId = filters.locationId;
      }

      if (filters.featured && filters.featured !== 'all') {
        params.featured = filters.featured;
      }

      if (filters.pricingType && filters.pricingType !== 'all') {
        params.pricingType = filters.pricingType;
      }

      if (filters.hasMissingMedia) {
        params.hasMissingMedia = 'true';
      }

      if (filters.hasMissingContent) {
        params.hasMissingContent = 'true';
      }

      if (filters.missingHighlights) {
        params.missingHighlights = 'true';
      }

      if (filters.lowRated) {
        params.lowRated = 'true';
      }

      if (filters.q) {
        params.q = filters.q;
      }

      if (filters.sort && filters.sort !== 'updated_desc') {
        params.sort = filters.sort;
      }

      return adminApi.tours(params);
    },
    placeholderData: keepPreviousData,
  });
}
