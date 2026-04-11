'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi } from '@/lib/api-client';

export function useAdminSettingsQuery() {
  return useQuery({
    queryKey: adminQueryKeys.settings.detail(),
    queryFn: () => adminApi.getSettings(),
  });
}

export function useAdminSettingsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Record<string, string>) => adminApi.updateSettings(data),
    onSuccess: async (response) => {
      queryClient.setQueryData(adminQueryKeys.settings.detail(), response);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.settings.all });
    },
  });
}
