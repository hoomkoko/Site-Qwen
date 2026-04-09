'use client';

import Link from 'next/link';
import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  BookCheck,
  CalendarDays,
  DollarSign,
  FileText,
  FolderKanban,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react';

import { toast } from '@/components/Toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCurrency } from '@/context/CurrencyContext';
import { adminApi } from '@/lib/api-client';
import {
  AdminActivityPanel,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useDashboardQueries } from '@/features/admin/dashboard/queries';

function resolveTotal(value: number | { total?: number } | undefined) {
  if (typeof value === 'number') {
    return value;
  }

  return value?.total ?? 0;
}

function bookingStatusTone(status?: string | null) {
  switch (status) {
    case 'PAID':
    case 'CONFIRMED':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function compactNumber(value: number) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(
    value
  );
}

export default function DashboardPageClient() {
  const queryClient = useQueryClient();
  const { formatPrice } = useCurrency();
  const { statsQuery, bookingsQuery, reviewsQuery } = useDashboardQueries();
  const stats = statsQuery.data;
  const isStatsDegraded = Boolean(stats?.degraded);
  const hasStatsError = Boolean(statsQuery.error);
  const hasBookingsError = Boolean(bookingsQuery.error);
  const hasReviewsError = Boolean(reviewsQuery.error);
  const failedPanels = [
    hasStatsError || isStatsDegraded ? 'overview metrics' : null,
    hasBookingsError ? 'recent bookings' : null,
    hasReviewsError ? 'latest reviews' : null,
  ].filter((value): value is string => Boolean(value));
  const isInitialLoading =
    !statsQuery.data &&
    !bookingsQuery.data &&
    !reviewsQuery.data &&
    (statsQuery.isPending || bookingsQuery.isPending || reviewsQuery.isPending);
  const recentBookings = bookingsQuery.data?.bookings ?? [];
  const recentReviews = reviewsQuery.data?.reviews ?? [];
  const attention = stats?.attentionQueue;
  const bookingSourceDistribution = stats?.bookingSourceDistribution ?? [];
  const conversionFunnel = stats?.conversionFunnel ?? [];
  const bookingSourceMax = Math.max(1, ...bookingSourceDistribution.map((item) => item.count));

  const refreshDashboard = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.bookings.all }),
    ]);
  }, [queryClient]);

  const recentActivity = useMemo(() => {
    const tourActivity = (stats?.recentlyEditedContent?.tours ?? []).map((tour) => ({
      id: `tour-${tour.id}`,
      title: tour.title,
      description: 'Tour content updated',
      meta: (
        <Link className="text-primary hover:underline" href={adminRoutes.tour(tour.id)}>
          Open editor
        </Link>
      ),
      timestamp: new Date(tour.updatedAt).toLocaleString(),
      badge: <Badge variant="outline">{tour.status ?? 'draft'}</Badge>,
    }));

    const postActivity = (stats?.recentlyEditedContent?.posts ?? []).map((post) => ({
      id: `post-${post.id}`,
      title: post.title,
      description: 'Post content updated',
      meta: (
        <Link
          className="text-primary hover:underline"
          href={adminRoutes.post(post.slug || post.id)}
        >
          Open editor
        </Link>
      ),
      timestamp: new Date(post.updatedAt).toLocaleString(),
      badge: <Badge variant="outline">{post.status ?? 'draft'}</Badge>,
    }));

    return [...tourActivity, ...postActivity]
      .sort((left, right) => (left.timestamp < right.timestamp ? 1 : -1))
      .slice(0, 8);
  }, [stats?.recentlyEditedContent?.posts, stats?.recentlyEditedContent?.tours]);

  const attentionCards = [
    {
      key: 'pending-bookings',
      title: 'Pending bookings',
      value: attention?.pendingBookings ?? 0,
      description: 'Bookings waiting for confirmation or follow-up.',
      href: '/admin/bookings',
      icon: BookCheck,
    },
    {
      key: 'unread-messages',
      title: 'Unread messages',
      value: attention?.unreadMessages ?? 0,
      description: 'Customer inquiries that still need a response.',
      href: '/admin/messages',
      icon: MessageSquare,
    },
    {
      key: 'pending-reviews',
      title: 'Pending reviews',
      value: attention?.pendingReviews ?? 0,
      description: 'Moderation items that need approval or rejection.',
      href: '/admin/reviews',
      icon: Sparkles,
    },
    {
      key: 'payment-risk',
      title: 'Payment risk',
      value:
        (attention?.failedPaymentCount ?? 0) +
        (attention?.refundQueueCount ?? 0) +
        (attention?.suspiciousPayments ?? 0),
      description: 'Failed payments, refund requests, and suspicious payment signals.',
      href: '/admin/bookings',
      icon: ShieldAlert,
    },
    {
      key: 'content-health',
      title: 'Tours missing essentials',
      value:
        (attention?.toursMissingMedia ?? 0) +
        (attention?.toursMissingSlug ?? 0) +
        (attention?.toursMissingHighlights ?? 0),
      description: 'Tours missing media, slugs, or highlight content.',
      href: '/admin/tours',
      icon: AlertTriangle,
    },
    {
      key: 'draft-posts',
      title: 'Draft posts',
      value: attention?.draftPostsNeedingAttention ?? 0,
      description: 'Editorial drafts that have been updated recently but not published.',
      href: '/admin/posts',
      icon: FileText,
    },
  ];

  if (isInitialLoading) {
    return <AdminLoadingState label="Loading the operations cockpit..." />;
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title="Operations Cockpit"
        description="Track revenue, customer ops, content quality, and the queues that need attention next."
        meta={
          <>
            <Badge variant="secondary">{resolveTotal(stats?.users)} total users</Badge>
            <Badge variant="outline">{stats?.bookings?.today ?? 0} bookings today</Badge>
            <Badge variant="outline">{attention?.pendingBookings ?? 0} pending bookings</Badge>
          </>
        }
        actions={
          <>
            <Button asChild>
              <Link href={adminRoutes.newTour()}>
                <FolderKanban data-icon="inline-start" />
                New tour
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={adminRoutes.newPost()}>
                <FileText data-icon="inline-start" />
                New post
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                void adminApi
                  .processEmails()
                  .then(async () => {
                    toast('Email queue processed.', 'success');
                    await refreshDashboard();
                  })
                  .catch(() => {
                    toast('Failed to process the email queue.', 'error');
                  });
              }}
            >
              <Mail data-icon="inline-start" />
              Process email queue
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                void adminApi
                  .syncExternalReviews()
                  .then(async () => {
                    toast('External review snapshot refreshed.', 'success');
                    await refreshDashboard();
                  })
                  .catch(() => {
                    toast('Failed to refresh external review data.', 'error');
                  });
              }}
            >
              <Sparkles data-icon="inline-start" />
              Sync external reviews
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                void adminApi
                  .syncRates()
                  .then(async () => {
                    toast('Exchange rates synced successfully.', 'success');
                    await refreshDashboard();
                  })
                  .catch(() => {
                    toast('Failed to sync exchange rates.', 'error');
                  });
              }}
            >
              <RefreshCw data-icon="inline-start" />
              Sync rates
            </Button>
            <Button variant="outline" asChild>
              <Link href={adminRoutes.gallery()}>
                <UploadCloud data-icon="inline-start" />
                Upload media
              </Link>
            </Button>
          </>
        }
      />

      {failedPanels.length > 0 ? (
        <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
          <AlertTriangle className="size-4 text-amber-600" />
          <AlertTitle>Live dashboard data is partially unavailable</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <p>
              {stats?.degradedMessage
                ? `${stats.degradedMessage} `
                : 'The overview is still available, but '}
              {!stats?.degradedMessage ? (
                <>
                  {failedPanels.length === 1
                    ? failedPanels[0]
                    : `${failedPanels.slice(0, -1).join(', ')} and ${failedPanels.at(-1)}`}{' '}
                  could not be loaded. This usually points to a failing admin API or database
                  connection.
                </>
              ) : failedPanels.length > 1 ? (
                <>
                  Additional panels are also unavailable:{' '}
                  {failedPanels.filter((panel) => panel !== 'overview metrics').join(', ')}.
                </>
              ) : null}
            </p>
            <div>
              <Button variant="outline" size="sm" onClick={() => void refreshDashboard()}>
                <RefreshCw data-icon="inline-start" />
                Retry dashboard data
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      <AdminStatsStrip
        items={[
          {
            label: 'Paid revenue',
            value: formatPrice(stats?.revenue ?? 0),
            icon: DollarSign,
            hint: `${stats?.bookings?.lastThirtyDays ?? 0} bookings in the last 30 days`,
          },
          {
            label: 'Bookings cadence',
            value: `${stats?.bookings?.today ?? 0} today`,
            icon: CalendarDays,
            hint: `${stats?.bookings?.lastWeek ?? 0} in the last 7 days`,
          },
          {
            label: 'Unread messages',
            value: stats?.unreadMessages ?? 0,
            icon: Mail,
            hint: 'Customer inbox items still waiting for a reply',
          },
          {
            label: 'Tour catalog',
            value: `${stats?.tours && typeof stats.tours !== 'number' ? (stats.tours.active ?? 0) : 0} active`,
            icon: FolderKanban,
            hint: `${stats?.tours && typeof stats.tours !== 'number' ? (stats.tours.draft ?? 0) : 0} draft tours`,
          },
          {
            label: 'Editorial output',
            value: `${stats?.posts && typeof stats.posts !== 'number' ? (stats.posts.published ?? 0) : 0} published`,
            icon: FileText,
            hint: `${stats?.posts && typeof stats.posts !== 'number' ? (stats.posts.draft ?? 0) : 0} drafts`,
          },
          {
            label: 'Subscriber growth',
            value:
              stats?.subscribers && typeof stats.subscribers !== 'number'
                ? `+${stats.subscribers.growthLastThirtyDays ?? 0}`
                : `+${resolveTotal(stats?.subscribers)}`,
            icon: Users,
            hint: `${resolveTotal(stats?.subscribers)} total subscribers`,
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Attention queue</CardTitle>
              <CardDescription>
                These are the queues that will unblock revenue, customer care, and content quality
                the fastest.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {attentionCards.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-slate-300 hover:bg-white"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
                        <Icon className="size-4" />
                      </div>
                      <ArrowUpRight className="size-4 text-slate-400 transition group-hover:text-slate-700" />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{item.title}</p>
                        <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                          {item.value}
                        </p>
                      </div>
                      <Badge
                        variant={item.value > 0 ? 'secondary' : 'outline'}
                        className={item.value > 0 ? 'bg-amber-100 text-amber-800' : ''}
                      >
                        {item.value > 0 ? 'Needs action' : 'Clear'}
                      </Badge>
                    </div>
                    <p className="mt-3 text-sm text-slate-500">{item.description}</p>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Recent bookings</CardTitle>
                <CardDescription>
                  The latest orders flowing into the booking operations console.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Tour</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentBookings.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium text-slate-900">
                              {booking.user?.name || 'Guest booking'}
                            </span>
                            <span className="text-xs text-slate-500">{booking.user?.email}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {booking.tour?.title || 'Unknown tour'}
                        </TableCell>
                        <TableCell>
                          <Badge className={bookingStatusTone(booking.status)} variant="outline">
                            {booking.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-slate-900">
                          {formatPrice(booking.totalPrice ?? 0)}
                        </TableCell>
                        <TableCell className="text-slate-500">
                          {new Date(booking.createdAt).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                    {recentBookings.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-10 text-center text-sm text-slate-500">
                          No recent bookings yet.
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Latest reviews</CardTitle>
                <CardDescription>
                  Recent customer sentiment coming in from live bookings.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {recentReviews.map((review) => (
                  <div key={review.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-900">{review.user?.name || 'Guest'}</p>
                      <Badge variant="outline">
                        {review.rating ?? review.overallRating ?? 0}/5
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">
                      {review.tour?.title || 'Tour review'}
                    </p>
                    <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                      {review.comment || review.content || 'No written feedback provided.'}
                    </p>
                  </div>
                ))}
                {recentReviews.length === 0 ? (
                  <p className="text-sm text-slate-500">No recent reviews yet.</p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance snapshot</CardTitle>
              <CardDescription>
                Keep the operational story compact: top earners, demand sources, and wishlist pull.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Top tours by revenue</h3>
                {(stats?.topRevenueTours ?? []).length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {(stats?.topRevenueTours ?? []).map((tour, index) => (
                      <div key={tour.tourId} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {index + 1}. {tour.title}
                          </p>
                          <p className="text-xs text-slate-500">Revenue leader</p>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {formatPrice(tour.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Revenue data is unavailable right now.
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">Top tours by bookings</h3>
                {(stats?.topBookedTours ?? []).length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {(stats?.topBookedTours ?? []).map((tour, index) => (
                      <div key={tour.tourId} className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {index + 1}. {tour.title}
                        </p>
                        <Badge variant="secondary">{compactNumber(tour.count)}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Booking leaderboard data is unavailable right now.
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">Conversion funnel</h3>
                {conversionFunnel.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {conversionFunnel.map((step, index) => (
                      <div key={step.label} className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-slate-900">
                            {index + 1}. {step.label}
                          </p>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{compactNumber(step.count)}</Badge>
                            {step.conversionRate !== null && step.conversionRate !== undefined ? (
                              <Badge variant="outline">{step.conversionRate}%</Badge>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Funnel conversion data is unavailable right now.
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">Booking source mix</h3>
                {bookingSourceDistribution.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {bookingSourceDistribution.map((source) => (
                      <div key={source.channel} className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-slate-700">{source.channel}</span>
                          <span className="text-slate-500">{source.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{
                              width: `${Math.min(100, (source.count / bookingSourceMax) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    Booking source data is unavailable right now.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <AdminActivityPanel
            title="Recently edited content"
            description="The latest tour and editorial changes flowing through the admin."
            items={recentActivity}
          />
        </div>
      </div>
    </section>
  );
}
