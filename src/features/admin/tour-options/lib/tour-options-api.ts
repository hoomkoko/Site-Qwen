import { getCsrfToken } from '@/lib/api-client';

import type { AdminTourOption } from '@/features/admin/tour-options/lib/tour-option-types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const csrfToken = getCsrfToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
      ...(options?.headers as Record<string, string> | undefined),
    },
    credentials: 'include',
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data as T;
}

export const tourOptionsAdminApi = {
  list: (tourId: string) => request<AdminTourOption[]>(`/api/admin/tours/${tourId}/options`),

  get: (tourId: string, optionId: string) =>
    request<AdminTourOption>(`/api/admin/tours/${tourId}/options/${optionId}`),

  create: (tourId: string, data: Record<string, unknown>) =>
    request<AdminTourOption>(`/api/admin/tours/${tourId}/options`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (tourId: string, optionId: string, data: Record<string, unknown>) =>
    request<AdminTourOption>(`/api/admin/tours/${tourId}/options/${optionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  remove: (tourId: string, optionId: string) =>
    request<{ message: string }>(`/api/admin/tours/${tourId}/options/${optionId}`, {
      method: 'DELETE',
    }),
};
