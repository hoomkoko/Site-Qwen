'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  toursApi,
  bookingsApi,
  reviewsApi,
  postsApi,
  destinationsApi,
  locationsApi,
  galleryApi,
  newsletterApi,
  adminApi,
  getCsrfToken,
  ApiTour,
} from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { toast } from '@/components/Toast';
import ConfirmModal from '@/components/admin/ConfirmModal';
import { askConfirm as _askConfirm } from '@/components/admin/screens/AdminScreenUtils';
import HomepageEditor from '@/components/admin/HomepageEditor';
import CategoriesEditor from '@/components/admin/CategoriesEditor';
import MessagesInbox from '@/components/admin/MessagesInbox';
import SiteSettingsEditor from '@/components/admin/SiteSettingsEditor';

// Screen components
import OverviewScreen from '@/components/admin/screens/OverviewScreen';
import ToursScreen from '@/components/admin/screens/ToursScreen';
import BookingsScreen from '@/components/admin/screens/BookingsScreen';
import UsersScreen from '@/components/admin/screens/UsersScreen';
import ReviewsScreen from '@/components/admin/screens/ReviewsScreen';
import NewsletterScreen from '@/components/admin/screens/NewsletterScreen';
import DestinationsScreen from '@/components/admin/screens/DestinationsScreen';
import LocationsScreen from '@/components/admin/screens/LocationsScreen';
import GalleryScreen from '@/components/admin/screens/GalleryScreen';
import PostsScreen from '@/components/admin/screens/PostsScreen';
import AuditScreen from '@/components/admin/screens/AuditScreen';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface AdminContentProps {
  initialScreen: string;
}

export default function AdminContent({ initialScreen }: AdminContentProps) {
  const router = useRouter();
  const { user, isAdmin, loading } = useAuth();
  const { formatPrice } = useCurrency();

  const [activeScreen, setActiveScreen] = useState(initialScreen);
  const [searchQuery, setSearchQuery] = useState('');

  // API data
  const [tours, setTours] = useState<any[]>([]);
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [gallery, setGallery] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const dataLoaded = useRef(false);

  // Pagination state
  const [tourPage, setTourPage] = useState(1);
  const [tourTotal, setTourTotal] = useState(0);
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [subscriberPage, setSubscriberPage] = useState(1);
  const [subscriberTotal, setSubscriberTotal] = useState(0);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditTypeFilter, setAuditTypeFilter] = useState('');

  // Stats sparkline
  const [dailyBookings, setDailyBookings] = useState<{ date: string; count: number }[]>([]);

  // Confirm delete modal
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const [syncingRates, setSyncingRates] = useState(false);

  const syncRates = async () => {
    setSyncingRates(true);
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch('/api/admin/sync-rates', {
        method: 'POST',
        headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
      });
      const data = await res.json();
      if (res.ok) {
        toast('Exchange rates synced successfully!', 'success');
      } else {
        toast(data.error || 'Failed to sync rates', 'error');
      }
    } catch {
      toast('Failed to sync rates', 'error');
    } finally {
      setSyncingRates(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) router.push('/');
  }, [user, isAdmin, router]);

  const loadData = useCallback(async () => {
    try {
      const [
        toursRes,
        bookingsRes,
        usersRes,
        reviewsRes,
        postsRes,
        destsRes,
        locsRes,
        galleryRes,
        subsRes,
      ] = await Promise.all([
        toursApi
          .list({ limit: '20', page: String(tourPage) })
          .catch(() => ({ tours: [], pagination: { total: 0 } })),
        bookingsApi
          .list({ limit: '25', page: String(bookingPage) })
          .catch(() => ({ bookings: [], pagination: { total: 0 } })),
        adminApi
          .users({ limit: '20', page: String(userPage) })
          .catch(() => ({ users: [], pagination: { total: 0 } })),
        reviewsApi
          .list({ limit: '20', page: String(reviewPage) })
          .catch(() => ({ reviews: [], pagination: { total: 0 } })),
        postsApi.list({ limit: '200' }).catch(() => ({ posts: [], pagination: { total: 0 } })),
        destinationsApi.list({ limit: '1000' }).catch(() => ({ destinations: [] })),
        locationsApi.list().catch(() => []),
        galleryApi.list({ limit: '1000' }).catch(() => ({ images: [] })),
        newsletterApi
          .list({ limit: '50', page: String(subscriberPage) })
          .catch(() => ({ subscribers: [], pagination: { total: 0 } })),
      ]);
      setTours(toursRes.tours || toursRes || []);
      setTourTotal(toursRes.pagination?.total ?? 0);
      setAllBookings(bookingsRes.bookings || bookingsRes || []);
      setBookingTotal(bookingsRes.pagination?.total ?? 0);
      setUsers(usersRes.users || usersRes || []);
      setUserTotal(usersRes.pagination?.total ?? 0);
      setReviews(reviewsRes.reviews || reviewsRes || []);
      setReviewTotal(reviewsRes.pagination?.total ?? 0);
      setPosts(postsRes.posts || postsRes || []);
      setDestinations(destsRes.destinations || destsRes || []);
      setLocations(Array.isArray(locsRes) ? locsRes : locsRes.locations || []);
      setGallery(galleryRes.images || galleryRes || []);
      setSubscribers(subsRes.subscribers || subsRes || []);
      setSubscriberTotal(subsRes.pagination?.total ?? 0);
    } catch (err) {
      console.error('Failed to load admin data', err);
    }
  }, [tourPage, bookingPage, userPage, reviewPage, subscriberPage]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const params: Record<string, string> = { limit: '50', page: String(auditPage) };
      if (auditActionFilter) params.action = auditActionFilter;
      if (auditTypeFilter) params.targetType = auditTypeFilter;
      const qs = '?' + new URLSearchParams(params).toString();
      const res = await fetch(`/api/admin/audit-logs${qs}`, { credentials: 'include' }).then((r) =>
        r.json()
      );
      setAuditLogs(res.data || []);
      setAuditTotal(res.pagination?.total ?? 0);
    } catch {
      console.error('Failed to load audit logs');
    }
  }, [auditPage, auditActionFilter, auditTypeFilter]);

  useEffect(() => {
    if (user && isAdmin) {
      loadData();
      fetch('/api/admin/stats', { credentials: 'include' })
        .then((r) => r.json())
        .then((data) => {
          if (data.data) setDailyBookings(data.data.dailyBookings || []);
        })
        .catch(() => {
          toast('İstatistikler yüklenemedi', 'error');
        });
    }
  }, [user, isAdmin, loadData]);

  useEffect(() => {
    if (user && isAdmin && activeScreen === 'audit') loadAuditLogs();
  }, [user, isAdmin, activeScreen, loadAuditLogs]);

  useEffect(() => {
    if (loading) return;
    if (user && !isAdmin) router.push('/');
  }, [user, isAdmin, loading, router]);

  // Keep activeScreen in sync with initialScreen when navigating
  useEffect(() => {
    setActiveScreen(initialScreen);
  }, [initialScreen]);

  if (loading || !user || !isAdmin) {
    return (
      <div
        style={{
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            border: '3px solid #fee2e2',
            borderTopColor: '#309cc7',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <p style={{ color: '#666' }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const askConfirm = (title: string, message: string, onConfirm: () => void) =>
    _askConfirm(setConfirmModal, title, message, onConfirm);

  const cloneTour = async (id: string) => {
    try {
      const original = await toursApi.get(id);
      const tour = (
        typeof original === 'object' && original !== null && 'tour' in original
          ? original.tour
          : original
      ) as ApiTour | undefined;
      if (!tour || !tour.id) throw new Error('Tour not found');
      const { id: _id, createdAt: _c, updatedAt: _u, slug: _s, ...rest } = tour;
      await toursApi.create({ ...rest, title: tour.title + ' (Copy)' });
      toast('Tour cloned!', 'success');
      loadData();
    } catch {
      toast('Failed to clone tour', 'error');
    }
  };

  const deleteTour = (id: string, title: string) => {
    askConfirm(
      'Delete Tour',
      `Are you sure you want to delete "${title}"? This action cannot be undone.`,
      async () => {
        try {
          await toursApi.delete(id);
          toast('Tour deleted', 'success');
          loadData();
        } catch {
          toast('Failed to delete tour', 'error');
        }
      }
    );
  };

  const deleteReview = (id: string, name: string) => {
    askConfirm('Delete Review', `Delete this review by ${name}?`, async () => {
      try {
        await reviewsApi.delete(id);
        toast('Review deleted', 'success');
        loadData();
      } catch {
        toast('Failed to delete review', 'error');
      }
    });
  };

  const changeBookingStatus = async (id: string, newStatus: string) => {
    try {
      await bookingsApi.updateStatus(id, newStatus);
      toast(`Booking status → ${newStatus}`, 'success');
      loadData();
    } catch {
      toast('Failed to update status', 'error');
    }
  };

  return (
    <>
      {activeScreen === 'overview' && (
        <OverviewScreen
          tours={tours}
          allBookings={allBookings}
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
      )}

      {activeScreen === 'tours' && (
        <ToursScreen
          tours={tours}
          tourPage={tourPage}
          tourTotal={tourTotal}
          searchQuery={searchQuery}
          formatPrice={formatPrice}
          onPageChange={setTourPage}
          onDelete={deleteTour}
          onClone={cloneTour}
          onReload={loadData}
        />
      )}

      {activeScreen === 'bookings' && (
        <BookingsScreen
          bookings={allBookings}
          bookingPage={bookingPage}
          bookingTotal={bookingTotal}
          searchQuery={searchQuery}
          formatPrice={formatPrice}
          onPageChange={setBookingPage}
          onReload={loadData}
        />
      )}

      {activeScreen === 'users' && (
        <UsersScreen
          users={users}
          userPage={userPage}
          userTotal={userTotal}
          setUserPage={setUserPage}
          searchQuery={searchQuery}
          onReload={loadData}
        />
      )}

      {activeScreen === 'reviews' && (
        <ReviewsScreen
          reviews={reviews}
          tours={tours}
          reviewPage={reviewPage}
          reviewTotal={reviewTotal}
          searchQuery={searchQuery}
          onPageChange={setReviewPage}
          onDelete={deleteReview}
          onReload={loadData}
        />
      )}

      {activeScreen === 'newsletter' && (
        <NewsletterScreen
          subscribers={subscribers}
          subscriberPage={subscriberPage}
          subscriberTotal={subscriberTotal}
          setSubscriberPage={setSubscriberPage}
          onReload={loadData}
          askConfirm={askConfirm}
        />
      )}

      {activeScreen === 'destinations' && (
        <DestinationsScreen
          destinations={destinations}
          tours={tours}
          onReload={loadData}
          askConfirm={askConfirm}
        />
      )}

      {activeScreen === 'locations' && (
        <LocationsScreen locations={locations} onReload={loadData} askConfirm={askConfirm} />
      )}

      {activeScreen === 'gallery' && (
        <GalleryScreen gallery={gallery} onReload={loadData} askConfirm={askConfirm} />
      )}

      {activeScreen === 'posts' && (
        <PostsScreen posts={posts} searchQuery={searchQuery} onReload={loadData} />
      )}

      {activeScreen === 'audit' && (
        <AuditScreen
          auditLogs={auditLogs}
          auditPage={auditPage}
          auditTotal={auditTotal}
          setAuditPage={setAuditPage}
          auditActionFilter={auditActionFilter}
          setAuditActionFilter={setAuditActionFilter}
          auditTypeFilter={auditTypeFilter}
          setAuditTypeFilter={setAuditTypeFilter}
        />
      )}

      {activeScreen === 'categories' && <CategoriesEditor />}
      {activeScreen === 'messages' && <MessagesInbox />}
      {activeScreen === 'homepage' && <HomepageEditor />}
      {activeScreen === 'settings' && <SiteSettingsEditor />}

      {/* Global Confirm Delete Modal */}
      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((m) => ({ ...m, open: false }))}
      />
    </>
  );
}
