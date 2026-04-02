'use client';

import Link from 'next/link';
import Image from 'next/image';
import { DollarSign, Star } from 'lucide-react';
import DashboardStats from '../DashboardStats';
import RecentBookingsTable from '../RecentBookingsTable';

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
}

function Sparkline({ data }: { data: { date: string; count: number }[] }) {
  if (!data.length) return null;
  const max = Math.max(...data.map((d) => d.count), 1);
  const w = 200;
  const h = 50;
  const points = data
    .map((d, i) => `${(i / (data.length - 1)) * w},${h - (d.count / max) * h}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polygon points={`0,${h} ${points} ${w},${h}`} fill="rgba(48,156,199,0.1)" />
      <polyline
        points={points}
        fill="none"
        stroke="var(--admin-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
}: Props) {
  const totalRevenue = allBookings.reduce((s: number, b: any) => s + (b.totalPrice || 0), 0);

  return (
    <section>
      <div className="screen-header row">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back - here&apos;s what&apos;s happening with SeaLand today.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/admin/tours/new" className="btn btn-primary">
            + New Tour
          </Link>
          <button className="btn btn-ghost" onClick={onSyncRates} disabled={syncingRates}>
            <DollarSign size={16} /> {syncingRates ? 'Syncing...' : 'Sync Rates'}
          </button>
        </div>
      </div>

      <DashboardStats
        totalRevenue={formatPrice(totalRevenue)}
        bookingsCount={allBookings.length}
        reviewsCount={reviews.length}
        usersCount={users.length}
        publishedCount={posts.filter((p: any) => p.status === 'published').length}
        subscribersCount={subscribers.length}
      />

      {dailyBookings.length > 0 && (
        <div className="data-card" style={{ marginTop: '1.5rem', padding: '1.5rem 2rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div>
              <h3
                style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--admin-text)' }}
              >
                Bookings - Last 7 Days
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--admin-muted)' }}>
                {dailyBookings.reduce((s, d) => s + d.count, 0)} total this week
              </p>
            </div>
            <Sparkline data={dailyBookings} />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              color: 'var(--admin-muted)',
            }}
          >
            {dailyBookings.map((d, i) => (
              <span key={i} style={{ textAlign: 'center' }}>
                <strong
                  style={{ display: 'block', color: 'var(--admin-text)', fontSize: '0.85rem' }}
                >
                  {d.count}
                </strong>
                {d.date}
              </span>
            ))}
          </div>
        </div>
      )}

      <RecentBookingsTable
        bookings={allBookings}
        formatPrice={formatPrice}
        onStatusChange={onStatusChange}
        onViewAll={() => {
          window.location.href = '/admin/bookings';
        }}
      />

      <div className="overview-grid" style={{ marginTop: '1.5rem' }}>
        <div className="data-card">
          <div className="card-header">
            <h2>Top Tours</h2>
          </div>
          <div className="mini-list">
            {[...tours]
              .sort((a: any, b: any) => (b.reviewCount || 0) - (a.reviewCount || 0))
              .slice(0, 5)
              .map((t: any) => (
                <Link
                  key={t.id}
                  href={`/admin/add-tour?id=${t.id}`}
                  className="mini-item"
                  style={{ textDecoration: 'none' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <Image
                    src={t.mainImage || '/images/1.jpg'}
                    alt=""
                    width={40}
                    height={40}
                    style={{ borderRadius: 8, objectFit: 'cover' }}
                    unoptimized
                  />
                  <div className="mini-info">
                    <h4>{t.title}</h4>
                    <span>
                      {t.reviewCount || 0} reviews - {t.rating} ★
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        </div>

        <div className="data-card">
          <div className="card-header">
            <h2>Latest Reviews</h2>
          </div>
          <div className="feedback-list">
            {[...reviews]
              .sort(
                (a: any, b: any) =>
                  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              )
              .slice(0, 4)
              .map((r: any) => (
                <div key={r.id} className="feedback-card">
                  <div className="fb-header">
                    <strong>{r.user?.name || 'Anonymous'}</strong>
                    <div className="stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          fill={i < r.overallRating ? '#ffb800' : 'none'}
                          color={i < r.overallRating ? '#ffb800' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  </div>
                  <p>
                    &ldquo;{(r.content || '').slice(0, 90)}
                    {(r.content || '').length > 90 ? '...' : ''}&rdquo;
                  </p>
                </div>
              ))}
            {reviews.length === 0 && <p style={{ color: 'var(--admin-muted)' }}>No reviews yet.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
