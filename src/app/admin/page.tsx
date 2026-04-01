'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { toursApi, bookingsApi, reviewsApi, postsApi, getCsrfToken } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import ConfirmModal from '@/components/admin/ConfirmModal';
import OverviewScreen from '@/components/admin/screens/OverviewScreen';

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function AdminDashboardPage() {
  const { user, isAdmin, loading } = useAuth();
  const { formatPrice } = useCurrency();
  const router = useRouter();

  const [tours, setTours] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [dailyBookings, setDailyBookings] = useState<{ date: string; count: number }[]>([]);
  const [syncingRates, setSyncingRates] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: '',
    message: '',
    onConfirm: () => { },
  });

  const loadData = useCallback(async () => {
    try {
      const [toursRes, bookingsRes, reviewsRes, postsRes] = await Promise.all([
        toursApi.list({ limit: '5', page: '1' }).catch(() => ({ tours: [] })),
        bookingsApi.list({ limit: '10', page: '1' }).catch(() => ({ bookings: [] })),
        reviewsApi.list({ limit: '5', page: '1' }).catch(() => ({ reviews: [] })),
        postsApi.list({ limit: '5', page: '1' }).catch(() => ({ posts: [] })),
      ]);
      setTours(toursRes.tours || []);
      setBookings(bookingsRes.bookings || []);
      setReviews(reviewsRes.reviews || []);
      setPosts(postsRes.posts || []);
    } catch {
      // Intentionally silent to keep dashboard resilient to partial API failures.
    }
  }, []);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.push('/');
  }, [user, isAdmin, loading, router]);

  useEffect(() => {
    if (user && isAdmin) {
      loadData();
      fetch('/api/admin/stats', { credentials: 'include' })
        .then(r => r.json())
        .then(d => {
          setDailyBookings(d.data?.dailyBookings || []);
          setUsers(d.data?.users ? new Array(d.data.users.total).fill({}) : []);
          setSubscribers(d.data?.subscribers ? new Array(d.data.subscribers.total).fill({}) : []);
        })
        .catch(() => { });
    }
  }, [user, isAdmin, loadData]);

  const syncRates = async () => {
    setSyncingRates(true);
    try {
      const token = getCsrfToken();
      const res = await fetch('/api/admin/sync-rates', {
        method: 'POST',
        headers: token ? { 'x-csrf-token': token } : {},
      });
      const data = await res.json();
      toast(res.ok ? 'Rates synced!' : (data.error || 'Failed'), res.ok ? 'success' : 'error');
    } catch {
      toast('Failed to sync rates', 'error');
    } finally {
      setSyncingRates(false);
    }
  };

  const changeBookingStatus = async (id: string, status: string) => {
    try {
      await bookingsApi.updateStatus(id, status);
      toast(`Status -> ${status}`, 'success');
      loadData();
    } catch {
      toast('Failed', 'error');
    }
  };

  if (loading || !user || !isAdmin) return null;

  return (
    <>
      <OverviewScreen
        tours={tours}
        allBookings={bookings}
        reviews={reviews}
        users={users}
        posts={posts}
        subscribers={subscribers}
        dailyBookings={dailyBookings}
        formatPrice={formatPrice}
        onStatusChange={changeBookingStatus}
        onSyncRates={syncRates}
        syncingRates={syncingRates}
      />

      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(m => ({ ...m, open: false }))}
      />
    </>
  );
}
