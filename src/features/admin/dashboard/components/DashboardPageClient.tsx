'use client';

import { useQueryClient } from '@tanstack/react-query';

import OverviewScreen from '@/components/admin/screens/OverviewScreen';
import { toast } from '@/components/Toast';
import { useCurrency } from '@/context/CurrencyContext';
import { adminApi, bookingsApi } from '@/lib/api-client';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useDashboardQueries } from '@/features/admin/dashboard/queries';

function resolveCount(value: number | { total?: number } | undefined) {
  if (typeof value === 'number') {
    return value;
  }

  return value?.total ?? 0;
}

export default function DashboardPageClient() {
  const queryClient = useQueryClient();
  const { formatPrice } = useCurrency();
  const { statsQuery, bookingsQuery, reviewsQuery, postsQuery, toursQuery } = useDashboardQueries();

  const isPending =
    statsQuery.isPending ||
    bookingsQuery.isPending ||
    reviewsQuery.isPending ||
    postsQuery.isPending ||
    toursQuery.isPending;

  const error =
    statsQuery.error ||
    bookingsQuery.error ||
    reviewsQuery.error ||
    postsQuery.error ||
    toursQuery.error;

  const refreshDashboard = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.bookings.all }),
    ]);
  };

  if (isPending) {
    return <AdminLoadingState label="Loading the dashboard..." />;
  }

  if (error) {
    return (
      <AdminErrorState
        title="Dashboard unavailable"
        message="The overview widgets could not be loaded."
        onRetry={() => {
          void refreshDashboard();
        }}
      />
    );
  }

  const stats = statsQuery.data;
  const recentBookings = bookingsQuery.data?.bookings ?? [];
  const reviews = reviewsQuery.data?.reviews ?? [];
  const posts = postsQuery.data?.posts ?? [];
  const tours = toursQuery.data?.tours ?? [];
  const usersCount = resolveCount(stats?.users);
  const subscribersCount = resolveCount(stats?.subscribers);

  return (
    <OverviewScreen
      tours={tours}
      allBookings={recentBookings}
      reviews={reviews}
      users={Array.from({ length: usersCount }, () => ({}))}
      posts={posts}
      subscribers={Array.from({ length: subscribersCount }, () => ({}))}
      dailyBookings={stats?.dailyBookings ?? []}
      formatPrice={formatPrice}
      summary={{
        totalRevenue: stats?.revenue ?? 0,
        bookingsCount: stats?.bookings?.total ?? recentBookings.length,
        reviewsCount: stats?.reviews?.total ?? reviews.length,
        usersCount,
        publishedCount: posts.filter((post: { status?: string }) => post.status === 'published')
          .length,
        subscribersCount,
      }}
      onStatusChange={async (id, status) => {
        try {
          await bookingsApi.updateStatus(id, status);
          toast(`Booking status -> ${status}`, 'success');
          await refreshDashboard();
        } catch {
          toast('Failed to update status', 'error');
        }
      }}
      onSyncRates={async () => {
        try {
          await adminApi.syncRates();
          toast('Exchange rates synced successfully!', 'success');
          await refreshDashboard();
        } catch {
          toast('Failed to sync rates', 'error');
        }
      }}
      syncingRates={false}
    />
  );
}
