'use client';

import Link from 'next/link';
import Image from 'next/image';
import { DollarSign, Star } from 'lucide-react';
import DashboardStats from '../DashboardStats';
import RecentBookingsTable from '../RecentBookingsTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.count), 1);
  const BAR_H = 80;

  return (
    <div className="flex items-end gap-1.5" style={{ height: BAR_H + 32 }}>
      {data.map((d, i) => {
        const pct = d.count / max;
        const barH = Math.max(pct * BAR_H, d.count > 0 ? 4 : 2);
        const label = d.date.slice(5); // MM-DD
        return (
          <div
            key={i}
            className="group flex flex-1 flex-col items-center gap-1"
            title={`${d.date}: ${d.count} booking${d.count !== 1 ? 's' : ''}`}
          >
            <span className="invisible text-[0.6rem] font-bold text-slate-600 group-hover:visible">
              {d.count}
            </span>
            <div
              className="w-full rounded-t-sm transition-all duration-200 group-hover:opacity-80"
              style={{
                height: barH,
                background:
                  pct > 0.7
                    ? 'var(--admin-primary, #309cc7)'
                    : pct > 0.3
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
    totalRevenue: allBookings.reduce((s: number, b: any) => s + (b.totalPrice || 0), 0),
    bookingsCount: allBookings.length,
    reviewsCount: reviews.length,
    usersCount: users.length,
    publishedCount: posts.filter((p: any) => p.status === 'published').length,
    subscribersCount: subscribers.length,
  };

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back — here&apos;s what&apos;s happening with SeaLand today.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/admin/tours/new">+ New Tour</Link>
          </Button>
          <Button variant="outline" onClick={onSyncRates} disabled={syncingRates}>
            <DollarSign size={16} /> {syncingRates ? 'Syncing...' : 'Sync Rates'}
          </Button>
        </div>
      </div>

      <DashboardStats
        totalRevenue={formatPrice(dashboardSummary.totalRevenue)}
        bookingsCount={dashboardSummary.bookingsCount}
        reviewsCount={dashboardSummary.reviewsCount}
        usersCount={dashboardSummary.usersCount}
        publishedCount={dashboardSummary.publishedCount}
        subscribersCount={dashboardSummary.subscribersCount}
      />

      {dailyBookings.length > 0 && (
        <Card className="mt-6">
          <CardContent className="pt-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-800">Bookings — Last 7 Days</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {dailyBookings.reduce((s, d) => s + d.count, 0)} total · hover a bar for details
              </p>
            </div>
            <BookingBarChart data={dailyBookings} />
          </CardContent>
        </Card>
      )}

      <RecentBookingsTable
        bookings={allBookings}
        formatPrice={formatPrice}
        onStatusChange={onStatusChange}
        onViewAll={() => {
          window.location.href = '/admin/bookings';
        }}
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Tours</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {[...tours]
                .sort((a: any, b: any) => (b.reviewCount || 0) - (a.reviewCount || 0))
                .slice(0, 5)
                .map((t: any) => (
                  <Link
                    key={t.id}
                    href={`/admin/add-tour?id=${t.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50"
                  >
                    <Image
                      src={t.mainImage || '/images/1.jpg'}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 shrink-0 rounded-lg object-cover"
                      unoptimized
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">{t.title}</p>
                      <p className="text-xs text-slate-400">
                        {t.reviewCount || 0} reviews · {t.rating} ★
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Latest Reviews</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...reviews]
              .sort(
                (a: any, b: any) =>
                  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              )
              .slice(0, 4)
              .map((r: any) => (
                <div key={r.id} className="rounded-lg border p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">
                      {r.user?.name || 'Anonymous'}
                    </span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          fill={i < r.overallRating ? '#ffb800' : 'none'}
                          color={i < r.overallRating ? '#ffb800' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 italic">
                    &ldquo;{(r.content || '').slice(0, 90)}
                    {(r.content || '').length > 90 ? '...' : ''}&rdquo;
                  </p>
                </div>
              ))}
            {reviews.length === 0 && <p className="text-sm text-slate-400">No reviews yet.</p>}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
