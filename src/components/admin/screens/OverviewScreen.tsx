'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  CalendarDays,
  DollarSign,
  FileText,
  Mail,
  Plus,
  RefreshCcw,
  Star,
  Users,
} from 'lucide-react';

import RecentBookingsTable from '../RecentBookingsTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AdminActivityPanel,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  tours: any[];
  allBookings: any[];
  reviews: any[];
  users: any[];
  posts: any[];
  subscribers: any[];
  dailyBookings: { date: string; count: number }[];
  formatPrice: (n: number) => string;
  onStatusChange: (id: string, status: string) => void;
  onSyncRates: () => void;
  syncingRates: boolean;
  summary?: {
    totalRevenue: number;
    bookingsCount: number;
    reviewsCount: number;
    usersCount: number;
    publishedCount: number;
    subscribersCount: number;
  };
}

function BookingBarChart({ data }: { data: { date: string; count: number }[] }) {
  if (!data.length) {
    return null;
  }

  const max = Math.max(...data.map((entry) => entry.count), 1);
  const barHeight = 80;

  return (
    <div className="flex items-end gap-1.5" style={{ height: barHeight + 32 }}>
      {data.map((entry) => {
        const percentage = entry.count / max;
        const columnHeight = Math.max(percentage * barHeight, entry.count > 0 ? 4 : 2);
        const label = entry.date.slice(5);

        return (
          <div
            key={entry.date}
            className="group flex flex-1 flex-col items-center gap-1"
            title={`${entry.date}: ${entry.count} booking${entry.count !== 1 ? 's' : ''}`}
          >
            <span className="invisible text-[0.6rem] font-bold text-slate-600 group-hover:visible">
              {entry.count}
            </span>
            <div
              className="w-full rounded-t-sm transition-all duration-200 group-hover:opacity-80"
              style={{
                height: columnHeight,
                background:
                  percentage > 0.7
                    ? 'var(--admin-primary, #309cc7)'
                    : percentage > 0.3
                      ? 'rgba(48,156,199,0.6)'
                      : 'rgba(48,156,199,0.25)',
              }}
            />
            <span className="text-[0.6rem] text-slate-400">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function OverviewScreen({
  tours,
  allBookings,
  reviews,
  users,
  posts,
  subscribers,
  dailyBookings,
  formatPrice,
  onStatusChange,
  onSyncRates,
  syncingRates,
  summary,
}: Props) {
  const dashboardSummary = summary ?? {
    totalRevenue: allBookings.reduce(
      (sum: number, booking: any) => sum + (booking.totalPrice || 0),
      0
    ),
    bookingsCount: allBookings.length,
    reviewsCount: reviews.length,
    usersCount: users.length,
    publishedCount: posts.filter((post: any) => post.status === 'published').length,
    subscribersCount: subscribers.length,
  };

  const latestReviews = [...reviews]
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const topTours = [...tours]
    .sort((a: any, b: any) => (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 5);

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title="Dashboard"
        description="Track revenue, reservation flow, and customer sentiment from one operations cockpit."
        meta={
          <>
            <Badge variant="secondary">{allBookings.length} recent bookings loaded</Badge>
            <Badge variant="outline">{reviews.length} recent reviews loaded</Badge>
            <Badge variant="outline">{tours.length} tours in focus</Badge>
          </>
        }
        actions={
          <>
            <Button asChild>
              <Link href="/admin/tours/new">
                <Plus data-icon="inline-start" />
                New Tour
              </Link>
            </Button>
            <Button variant="outline" onClick={onSyncRates} disabled={syncingRates}>
              <RefreshCcw data-icon="inline-start" />
              {syncingRates ? 'Syncing...' : 'Sync Rates'}
            </Button>
          </>
        }
      />

      <AdminStatsStrip
        items={[
          {
            label: 'Revenue',
            value: formatPrice(dashboardSummary.totalRevenue),
            icon: DollarSign,
            hint: 'All captured booking revenue',
          },
          {
            label: 'Bookings',
            value: dashboardSummary.bookingsCount,
            icon: CalendarDays,
            hint: 'Reservations tracked in admin',
          },
          {
            label: 'Reviews',
            value: dashboardSummary.reviewsCount,
            icon: Star,
            hint: 'Submitted customer reviews',
          },
          {
            label: 'Users',
            value: dashboardSummary.usersCount,
            icon: Users,
            hint: 'Registered customer accounts',
          },
          {
            label: 'Published Posts',
            value: dashboardSummary.publishedCount,
            icon: FileText,
            hint: 'Live editorial content',
          },
          {
            label: 'Subscribers',
            value: dashboardSummary.subscribersCount,
            icon: Mail,
            hint: 'Newsletter audience size',
          },
        ]}
      />

      {dailyBookings.length > 0 ? (
        <Card>
          <CardHeader className="flex flex-col gap-1.5 border-b border-slate-100">
            <CardTitle className="text-base">Bookings: Last 7 days</CardTitle>
            <CardDescription>
              {dailyBookings.reduce((sum, day) => sum + day.count, 0)} total bookings across the
              latest seven-day window.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <BookingBarChart data={dailyBookings} />
          </CardContent>
        </Card>
      ) : null}

      <RecentBookingsTable
        bookings={allBookings}
        formatPrice={formatPrice}
        onStatusChange={onStatusChange}
        onViewAll={() => {
          window.location.href = '/admin/bookings';
        }}
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader className="flex flex-col gap-1.5 border-b border-slate-100">
            <CardTitle className="text-base">Top Tours</CardTitle>
            <CardDescription>Highest-reviewed tours currently driving the catalog.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {topTours.map((tour: any) => (
                <Link
                  key={tour.id}
                  href={`/admin/add-tour?id=${tour.id}`}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                >
                  <Image
                    src={tour.mainImage || '/images/1.jpg'}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded-xl object-cover"
                    unoptimized
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{tour.title}</p>
                    <p className="text-xs text-slate-500">
                      {tour.reviewCount || 0} reviews - {tour.rating || 0} rating
                    </p>
                  </div>
                  <Badge variant="outline">{formatPrice(tour.price || 0)}</Badge>
                </Link>
              ))}
              {topTours.length === 0 ? (
                <div className="px-5 py-8 text-sm text-slate-500">No tours available yet.</div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <AdminActivityPanel
          title="Latest Reviews"
          description="Fresh customer feedback requiring awareness or follow-up."
          items={latestReviews.map((review: any) => ({
            id: review.id,
            title: review.user?.name || 'Anonymous reviewer',
            description: (
              <p>
                &ldquo;{(review.content || '').slice(0, 110)}
                {(review.content || '').length > 110 ? '...' : ''}&rdquo;
              </p>
            ),
            meta: <span>{review.tour?.title || 'General tour feedback'}</span>,
            timestamp: review.createdAt
              ? new Date(review.createdAt).toLocaleDateString()
              : 'Recent',
            badge: (
              <Badge className="border-amber-200 bg-amber-50 text-amber-700" variant="outline">
                {review.overallRating || 0}/5
              </Badge>
            ),
          }))}
        />
      </div>
    </section>
  );
}
