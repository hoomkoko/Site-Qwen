'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import BookingsScreen from '@/components/admin/screens/BookingsScreen';
import { useCurrency } from '@/context/CurrencyContext';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminBookingsQuery } from '@/features/admin/bookings/queries';

export default function BookingsPageClient() {
  const [page, setPage] = useState(1);
  const { formatPrice } = useCurrency();
  const queryClient = useQueryClient();
  const searchQuery = useAdminSearchQuery();
  const bookingsQuery = useAdminBookingsQuery(page);

  const refreshBookings = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.bookings.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

  if (bookingsQuery.isPending) {
    return <AdminLoadingState label="Loading bookings..." />;
  }

  if (bookingsQuery.error) {
    return (
      <AdminErrorState
        title="Bookings unavailable"
        message="The booking operations view could not be loaded."
        onRetry={() => {
          void refreshBookings();
        }}
      />
    );
  }

  return (
    <BookingsScreen
      bookings={bookingsQuery.data?.bookings ?? []}
      bookingPage={page}
      bookingTotal={bookingsQuery.data?.pagination?.total ?? 0}
      searchQuery={searchQuery}
      formatPrice={formatPrice}
      onPageChange={setPage}
      onReload={() => {
        void refreshBookings();
      }}
    />
  );
}
