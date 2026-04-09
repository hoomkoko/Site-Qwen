'use client';

import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

const COUNTER_STALE_TIME = 30_000;
const COUNTER_REFETCH_INTERVAL = 60_000;

export function useUnreadMessageCount() {
  const { data } = useQuery({
    queryKey: adminQueryKeys.messages.list({ limit: '1' }),
    queryFn: () => adminApi.messages({ limit: '1' }),
    staleTime: COUNTER_STALE_TIME,
    refetchInterval: COUNTER_REFETCH_INTERVAL,
    refetchOnWindowFocus: false,
    select: (data) => data.counts?.unread ?? data.pagination?.total ?? 0,
  });

  return data ?? 0;
}

export function usePendingBookingCount() {
  const { data } = useQuery({
    queryKey: adminQueryKeys.bookings.badge('PENDING'),
    queryFn: () => adminApi.bookings({ status: 'PENDING', limit: '1' }),
    staleTime: COUNTER_STALE_TIME,
    refetchInterval: COUNTER_REFETCH_INTERVAL,
    refetchOnWindowFocus: false,
    select: (data) => data.pagination?.total ?? 0,
  });

  return data ?? 0;
}

/**
 * Shared admin counters — used by sidebar badges and topbar.
 * Replaces ad hoc per-component fetches with a single data layer.
 */
export function useAdminCounters() {
  const unreadMessages = useUnreadMessageCount();
  const pendingBookings = usePendingBookingCount();

  return {
    unreadMessages,
    pendingBookings,
  };
}
