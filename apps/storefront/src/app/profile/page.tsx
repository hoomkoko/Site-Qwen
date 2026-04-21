'use client';

import { useEffect, useState, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  bookingsApi,
  wishlistApi,
  getCsrfToken,
  ApiBooking,
  ApiWishlistItem,
  WishlistListResponse,
} from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import { validatePassword } from '@/lib/security';
import Link from 'next/link';
import Image from 'next/image';
import {
  User,
  Calendar,
  Shield,
  Heart,
  ShoppingCart,
  LogOut,
  XCircle,
  Eye,
  Star,
  Camera,
  Trash2,
  Clock,
  MapPin,
  FileText,
  RefreshCw,
  Gift,
  Copy,
  Check,
} from 'lucide-react';
import BookingTimeline, { getTimelineStatus } from '@/components/common/BookingTimeline';
import VoucherModal from '@/components/common/VoucherModal';
import ReviewModal from '@/components/common/ReviewModal';
import RescheduleModal from '@/components/common/RescheduleModal';

interface Booking {
  id: string;
  tourId: string;
  tour: { id: string; title: string; slug: string; mainImage: string; price?: number };
  adultCount: number;
  childCount: number;
  totalPrice: number;
  bookingDate: string | null;
  status: string;
  paymentStatus: string | null;
  createdAt: string;
}

interface UserReview {
  id: string;
  tourId: string;
  tour: { id: string; title: string; slug: string; mainImage?: string };
  overallRating: number;
  content: string;
  status: string;
  createdAt: string;
}

interface WishlistItem {
  id: string;
  tourId: string;
  tour: {
    id: string;
    title: string;
    slug: string;
    mainImage: string;
    price: number;
    rating: number;
    durationText: string;
    category?: { name: string };
    location?: { name: string };
  };
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          Loading...
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}

function ProfilePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, logout, updateUser, changePassword, loading } = useAuth();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState('info');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Password form
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  // Expandable booking
  const [expandedBooking, setExpandedBooking] = useState<string | null>(null);

  // Referral
  const [referral, setReferral] = useState<{
    code: string;
    stats: { invited: number; completed: number; earned: number };
    history: { id: string; status: string; rewardAmount: number; createdAt: string }[];
  } | null>(null);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [referralApplying, setReferralApplying] = useState(false);
  const [referralCopied, setReferralCopied] = useState(false);

  // Modal states
  const [voucherBooking, setVoucherBooking] = useState<Booking | null>(null);
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rescheduleBooking, setRescheduleBooking] = useState<Booking | null>(null);

  const normalizeBookings = (items: ApiBooking[]): Booking[] =>
    items.map((booking) => ({
      id: booking.id,
      tourId: booking.tourId,
      tour: {
        id: booking.tour?.id || booking.tourId,
        title: booking.tour?.title || 'Tour',
        slug: booking.tour?.slug || booking.tourId,
        mainImage: booking.tour?.mainImage || booking.tour?.image || '',
        price: booking.tour?.price,
      },
      adultCount: booking.adultCount ?? 0,
      childCount: booking.childCount ?? 0,
      totalPrice: booking.totalPrice ?? 0,
      bookingDate: booking.bookingDate ?? null,
      status: booking.status || 'PENDING',
      paymentStatus: booking.paymentStatus ?? null,
      createdAt: booking.createdAt || new Date().toISOString(),
    }));

  const normalizeWishlist = (input: WishlistListResponse): WishlistItem[] => {
    const items: ApiWishlistItem[] = Array.isArray(input) ? input : input.wishlist || [];
    return items
      .filter(
        (
          item
        ): item is ApiWishlistItem & { id: string; tour: NonNullable<ApiWishlistItem['tour']> } =>
          Boolean(item.id && item.tour)
      )
      .map((item) => ({
        id: item.id,
        tourId: item.tourId,
        tour: {
          id: item.tour.id,
          title: item.tour.title || 'Tour',
          slug: item.tour.slug || item.tour.id,
          mainImage: item.tour.mainImage || item.tour.image || '',
          price: item.tour.price || 0,
          rating: item.tour.rating || 0,
          durationText: item.tour.durationText || item.tour.duration || '',
          category:
            typeof item.tour.category === 'object' && item.tour.category
              ? { name: item.tour.category.name || '' }
              : undefined,
          location:
            typeof item.tour.location === 'object' && item.tour.location
              ? { name: item.tour.location.name || '' }
              : undefined,
        },
      }));
  };

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/');
      return;
    }
    const tab = searchParams.get('tab');
    if (tab && ['info', 'bookings', 'security', 'reviews', 'wishlist', 'referral'].includes(tab)) {
      setActiveTab(tab);
    }
    setName(user.name || '');
    setEmail(user.email || '');
    bookingsApi
      .list({ limit: '100' })
      .then((res) => {
        setBookings(normalizeBookings(res.bookings || []));
      })
      .catch(() => setBookings([]));
    fetch('/api/profile/reviews')
      .then((r) => r.json())
      .then((data) => {
        setReviews(data.data || []);
      })
      .catch(() => setReviews([]));
    wishlistApi
      .list()
      .then((data) => {
        setWishlistItems(normalizeWishlist(data));
      })
      .catch(() => setWishlistItems([]));
    fetch('/api/referral', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.data) setReferral(d.data);
      })
      .catch(() => {});
  }, [user, loading, searchParams, router]);

  if (loading || !user) return null;

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({ name, email });
    toast(t('profile_updated') || 'Profile updated successfully!', 'success');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      toast(t('password_mismatch') || 'Passwords do not match.', 'error');
      return;
    }
    if (!validatePassword(newPass)) {
      toast(
        'Password must be at least 8 characters with uppercase, lowercase, and a number.',
        'error'
      );
      return;
    }
    const result = await changePassword(oldPass, newPass);
    if (result.success) {
      toast(t('password_changed') || 'Password changed successfully!', 'success');
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
    } else {
      toast(result.message || t('wrong_password') || 'Current password is incorrect.', 'error');
    }
  };

  const refreshBookings = async () => {
    try {
      const res = await bookingsApi.list({ limit: '100' });
      setBookings(normalizeBookings(res.bookings || []));
    } catch {
      toast('Rezervasyonlar yüklenemedi', 'error');
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (confirm(t('cancel_booking_confirm') || 'Are you sure you want to cancel this booking?')) {
      try {
        await bookingsApi.updateStatus(String(id), 'CANCELLED');
        const res = await bookingsApi.list({ limit: '100' });
        setBookings(normalizeBookings(res.bookings || []));
      } catch {
        toast('Failed to cancel booking', 'error');
      }
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const csrfToken = getCsrfToken();
      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
        headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
      });
      const data = await res.json();
      if (res.ok) {
        updateUser({ image: data.url });
        toast(t('profile_photo_updated') || 'Profile photo updated!', 'success');
      } else {
        toast(data.error || 'Upload failed', 'error');
      }
    } catch {
      toast('Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveWishlist = async (tourId: string) => {
    try {
      await wishlistApi.toggle(tourId);
      setWishlistItems((prev) => prev.filter((w) => w.tour.id !== tourId));
      toast(t('removed_from_wishlist') || 'Removed from wishlist', 'success');
    } catch {
      toast('Failed', 'error');
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={14}
        fill={i < rating ? '#f59e0b' : 'none'}
        color={i < rating ? '#f59e0b' : '#cbd5e1'}
      />
    ));
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return '#166534';
      case 'pending':
        return '#92400e';
      case 'cancelled':
        return '#991b1b';
      default:
        return '#64748b';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return '#dcfce7';
      case 'pending':
        return '#fef3c7';
      case 'cancelled':
        return '#fee2e2';
      default:
        return '#f1f5f9';
    }
  };

  return (
    <div className="profile-wrapper">
      <section
        className="info-hero"
        style={{
          height: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)',
          color: 'white',
          marginBottom: '3rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
              fontFamily: 'var(--font-heading)',
              marginBottom: '1rem',
            }}
          >
            {t('My Profile')}
          </h1>
          <p style={{ opacity: 0.8 }}>{t('Manage your bookings and account settings')}</p>
        </div>
      </section>

      <div className="profile-page">
        <div className="profile-container">
          {/* Sidebar */}
          <aside className="profile-sidebar">
            <div className="profile-avatar-wrapper">
              {user.image ? (
                <Image
                  src={user.image}
                  alt={user.name || 'Avatar'}
                  width={80}
                  height={80}
                  className="profile-avatar-img"
                  style={{ borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div className="profile-avatar">{user.name?.charAt(0).toUpperCase() || 'U'}</div>
              )}
              <button
                className="avatar-upload-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title={t('change_photo') || 'Change photo'}
              >
                <Camera size={14} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleAvatarUpload}
                style={{ display: 'none' }}
              />
            </div>
            <h3 className="profile-name">{user.name}</h3>
            <p className="profile-email">{user.email}</p>
            {((user?.loyaltyPoints as number | undefined) ?? 0) > 0 && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 8,
                  padding: '6px 14px',
                  background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                  borderRadius: 20,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#92400e',
                }}
              >
                ⭐ {(user?.loyaltyPoints as number).toLocaleString()} Loyalty Points
              </div>
            )}

            <nav className="profile-nav">
              <button
                className={`profile-nav-btn ${activeTab === 'info' ? 'active' : ''}`}
                onClick={() => setActiveTab('info')}
                style={{ display: 'flex' }}
              >
                <User size={18} /> {t('personal_info') || 'Personal Info'}
              </button>
              <button
                className={`profile-nav-btn ${activeTab === 'bookings' ? 'active' : ''}`}
                onClick={() => setActiveTab('bookings')}
                style={{ display: 'flex' }}
              >
                <Calendar size={18} /> {t('my_bookings') || 'My Bookings'}
              </button>
              <button
                className={`profile-nav-btn ${activeTab === 'security' ? 'active' : ''}`}
                onClick={() => setActiveTab('security')}
                style={{ display: 'flex' }}
              >
                <Shield size={18} /> {t('Security')}
              </button>
              <button
                className={`profile-nav-btn ${activeTab === 'reviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('reviews')}
                style={{ display: 'flex' }}
              >
                <Star size={18} /> {t('my_reviews') || 'My Reviews'}
              </button>
              <button
                className={`profile-nav-btn ${activeTab === 'wishlist' ? 'active' : ''}`}
                onClick={() => setActiveTab('wishlist')}
                style={{ display: 'flex' }}
              >
                <Heart size={18} /> {t('wishlist') || 'Wishlist'}
              </button>
              <button
                className={`profile-nav-btn ${activeTab === 'referral' ? 'active' : ''}`}
                onClick={() => setActiveTab('referral')}
                style={{ display: 'flex' }}
              >
                <Gift size={18} /> Refer & Earn
              </button>
              <button
                className="profile-nav-btn"
                style={{ display: 'flex' }}
                onClick={() => router.push('/checkout')}
              >
                <ShoppingCart size={18} /> {t('checkout') || 'Checkout'}
              </button>
              <button
                className="profile-nav-btn logout"
                onClick={handleLogout}
                style={{ display: 'flex' }}
              >
                <LogOut size={18} /> {t('logout') || 'Logout'}
              </button>
            </nav>
          </aside>

          {/* Content */}
          <div className="profile-content">
            {/* Personal Info Tab */}
            {activeTab === 'info' && (
              <div className="content-card">
                <h2>{t('personal_info') || 'Personal Information'}</h2>
                <form onSubmit={handleUpdateProfile}>
                  <div className="form-group">
                    <label>{t('full_name') || 'Full Name'}</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 font-semibold text-white transition-colors"
                  >
                    {t('update_profile') || 'Update Profile'}
                  </button>
                </form>
              </div>
            )}

            {/* Bookings Tab */}
            {activeTab === 'bookings' && (
              <div className="content-card">
                <h2>{t('my_bookings') || 'My Bookings'}</h2>
                {bookings.length === 0 ? (
                  <div className="empty-state">
                    <Calendar size={48} color="#cbd5e1" />
                    <p>{t('no_bookings') || 'No bookings yet.'}</p>
                    <Link
                      href="/tours"
                      className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 font-semibold text-white no-underline transition-colors"
                    >
                      {t('explore_tours') || 'Explore Tours'}
                    </Link>
                  </div>
                ) : (
                  <div className="bookings-list">
                    {bookings.map((booking) => (
                      <div key={booking.id} className="booking-item">
                        <div className="booking-header">
                          <div className="booking-id">
                            <strong>{booking.tour?.title || 'Tour'}</strong>
                            <span className="booking-date">
                              {booking.createdAt
                                ? new Date(booking.createdAt).toLocaleDateString()
                                : ''}
                            </span>
                          </div>
                          <div className="booking-meta">
                            <span
                              className="status-badge"
                              style={{
                                background: getStatusBg(booking.status),
                                color: getStatusColor(booking.status),
                              }}
                            >
                              {booking.status}
                            </span>
                            <strong className="booking-total">
                              {formatPrice(booking.totalPrice)}
                            </strong>
                          </div>
                        </div>

                        {/* Booking Timeline */}
                        <div style={{ margin: '1rem 0 0.5rem' }}>
                          <BookingTimeline status={getTimelineStatus(booking)} />
                        </div>

                        <div className="booking-items-preview">
                          <span>
                            {booking.adultCount} Adult{booking.adultCount > 1 ? 's' : ''}
                            {booking.childCount > 0
                              ? `, ${booking.childCount} Child${booking.childCount > 1 ? 'ren' : ''}`
                              : ''}
                          </span>
                        </div>

                        <div className="booking-actions">
                          <button
                            className="btn-text"
                            onClick={() =>
                              setExpandedBooking(expandedBooking === booking.id ? null : booking.id)
                            }
                          >
                            <Eye size={14} />{' '}
                            {expandedBooking === booking.id ? 'Hide Details' : 'View Details'}
                          </button>
                          {(booking.status === 'PAID' || booking.status === 'PENDING') && (
                            <button className="btn-text" onClick={() => setVoucherBooking(booking)}>
                              <FileText size={14} /> E-Ticket
                            </button>
                          )}
                          {(booking.status === 'PAID' || booking.status === 'PENDING') && (
                            <button
                              className="btn-text"
                              onClick={() => setRescheduleBooking(booking)}
                            >
                              <RefreshCw size={14} /> Reschedule
                            </button>
                          )}
                          {booking.status === 'PAID' && (
                            <button className="btn-text" onClick={() => setReviewBooking(booking)}>
                              <Star size={14} /> Review
                            </button>
                          )}
                          {booking.status.toLowerCase() === 'pending' && (
                            <button
                              className="btn-text danger"
                              onClick={() => handleCancelBooking(booking.id)}
                            >
                              <XCircle size={14} /> {t('cancel') || 'Cancel'}
                            </button>
                          )}
                        </div>

                        {expandedBooking === booking.id && (
                          <div className="booking-detail">
                            <div className="detail-item">
                              <strong>{booking.tour?.title}</strong>
                              <span>
                                {booking.adultCount} Adults, {booking.childCount} Children
                              </span>
                              <span>{formatPrice(booking.totalPrice)}</span>
                            </div>
                            {booking.bookingDate && (
                              <div className="detail-item">
                                <span>
                                  Date:{' '}
                                  {new Date(booking.bookingDate).toLocaleDateString('en-US', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                            )}
                            <div className="detail-item" style={{ fontWeight: 700 }}>
                              <span>Payment: {booking.paymentStatus || 'PENDING'}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="content-card">
                <h2>{t('change_password') || 'Change Password'}</h2>
                <form onSubmit={handleChangePassword}>
                  <div className="form-group">
                    <label>{t('current_password') || 'Current Password'}</label>
                    <input
                      type="password"
                      value={oldPass}
                      onChange={(e) => setOldPass(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>{t('new_password') || 'New Password'}</label>
                    <input
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="form-group">
                    <label>{t('Confirm New Password')}</label>
                    <input
                      type="password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 font-semibold text-white transition-colors"
                  >
                    {t('update_password') || 'Update Password'}
                  </button>
                </form>
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === 'reviews' && (
              <div className="content-card">
                <h2>{t('my_reviews') || 'My Reviews'}</h2>
                {reviews.length === 0 ? (
                  <div className="empty-state">
                    <Star size={48} color="#cbd5e1" />
                    <p>{t('no_reviews') || "You haven't written any reviews yet."}</p>
                    <Link
                      href="/tours"
                      className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 font-semibold text-white no-underline transition-colors"
                    >
                      {t('explore_tours') || 'Explore Tours'}
                    </Link>
                  </div>
                ) : (
                  <div className="reviews-list">
                    {reviews.map((review) => (
                      <div key={review.id} className="review-item">
                        <div className="review-header">
                          <div>
                            <Link
                              href={`/tours/${review.tour?.slug}`}
                              className="review-tour-title"
                            >
                              {review.tour?.title || 'Tour'}
                            </Link>
                            <div className="review-stars">{renderStars(review.overallRating)}</div>
                          </div>
                          <div className="review-meta">
                            <span
                              className="status-badge"
                              style={{
                                background: review.status === 'approved' ? '#dcfce7' : '#fef3c7',
                                color: review.status === 'approved' ? '#166534' : '#92400e',
                              }}
                            >
                              {review.status === 'approved'
                                ? t('approved') || 'Approved'
                                : t('pending') || 'Pending'}
                            </span>
                            <span className="review-date">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        {review.content && <p className="review-comment">{review.content}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Referral Tab */}
            {activeTab === 'referral' && (
              <div className="content-card">
                <h2>Refer & Earn</h2>
                <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                  Share your referral code and earn rewards when friends complete their first
                  booking.
                </p>

                {/* Your referral code */}
                {referral?.code && (
                  <div style={{ marginBottom: '2rem' }}>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        marginBottom: '0.5rem',
                      }}
                    >
                      Your Referral Code
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          flex: 1,
                          background: '#f8fafc',
                          border: '2px dashed #e2e8f0',
                          borderRadius: 12,
                          padding: '0.9rem 1.25rem',
                          fontSize: '1.4rem',
                          fontWeight: 800,
                          letterSpacing: '0.12em',
                          color: 'var(--primary)',
                          fontFamily: 'monospace',
                        }}
                      >
                        {referral.code}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(referral.code);
                          setReferralCopied(true);
                          setTimeout(() => setReferralCopied(false), 2000);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '0.75rem 1.25rem',
                          borderRadius: 12,
                          background: referralCopied ? '#dcfce7' : 'var(--primary)',
                          color: referralCopied ? '#166534' : 'white',
                          border: 'none',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.875rem',
                          transition: 'all 0.2s',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {referralCopied ? (
                          <>
                            <Check size={15} /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={15} /> Copy Code
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Stats */}
                {referral?.stats && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '1rem',
                      marginBottom: '2rem',
                    }}
                  >
                    {[
                      { label: 'Friends Invited', value: referral.stats.invited, icon: '👥' },
                      { label: 'Completed', value: referral.stats.completed, icon: '✅' },
                      { label: 'Rewards Earned', value: `$${referral.stats.earned}`, icon: '💰' },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        style={{
                          background: '#f8fafc',
                          borderRadius: 16,
                          padding: '1.25rem',
                          textAlign: 'center',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ fontSize: '1.75rem', marginBottom: 4 }}>{stat.icon}</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b' }}>
                          {stat.value}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 2 }}>
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Apply a referral code */}
                <div
                  style={{
                    background: '#f0f9ff',
                    borderRadius: 16,
                    padding: '1.25rem 1.5rem',
                    marginBottom: '2rem',
                    border: '1px solid #bae6fd',
                  }}
                >
                  <p
                    style={{
                      fontWeight: 700,
                      marginBottom: '0.75rem',
                      fontSize: '0.9rem',
                      color: '#0c4a6e',
                    }}
                  >
                    Have a referral code from a friend?
                  </p>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!referralCodeInput.trim()) return;
                      setReferralApplying(true);
                      try {
                        const res = await fetch('/api/referral', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          credentials: 'include',
                          body: JSON.stringify({ code: referralCodeInput.trim() }),
                        });
                        const data = await res.json();
                        if (res.ok) {
                          toast('Referral code applied successfully!', 'success');
                          setReferralCodeInput('');
                        } else {
                          toast(data.error || 'Invalid referral code', 'error');
                        }
                      } catch {
                        toast('Failed to apply code', 'error');
                      } finally {
                        setReferralApplying(false);
                      }
                    }}
                    style={{ display: 'flex', gap: '0.75rem' }}
                  >
                    <input
                      type="text"
                      placeholder="Enter referral code"
                      value={referralCodeInput}
                      onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                      style={{
                        flex: 1,
                        padding: '0.65rem 1rem',
                        borderRadius: 10,
                        border: '1px solid #bae6fd',
                        background: 'white',
                        fontSize: '0.9rem',
                        fontFamily: 'monospace',
                        letterSpacing: '0.05em',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={referralApplying || !referralCodeInput.trim()}
                      className="bg-primary hover:bg-primary/90 rounded-full px-5 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
                    >
                      {referralApplying ? 'Applying…' : 'Apply'}
                    </button>
                  </form>
                </div>

                {/* History */}
                {referral?.history && referral.history.length > 0 && (
                  <div>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        marginBottom: '0.75rem',
                      }}
                    >
                      Referral History
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {referral.history.map((r) => (
                        <div
                          key={r.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.75rem 1rem',
                            borderRadius: 10,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            fontSize: '0.875rem',
                          }}
                        >
                          <span style={{ color: '#475569' }}>
                            {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                          <span
                            style={{
                              padding: '0.2rem 0.75rem',
                              borderRadius: 20,
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              background: r.status === 'COMPLETED' ? '#dcfce7' : '#fef3c7',
                              color: r.status === 'COMPLETED' ? '#166534' : '#92400e',
                            }}
                          >
                            {r.status}
                          </span>
                          {r.status === 'COMPLETED' && (
                            <span style={{ fontWeight: 700, color: '#166534' }}>
                              +${r.rewardAmount}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === 'wishlist' && (
              <div className="content-card">
                <h2>{t('wishlist') || 'Wishlist'}</h2>
                {wishlistItems.length === 0 ? (
                  <div className="empty-state">
                    <Heart size={48} color="#cbd5e1" />
                    <p>{t('empty_wishlist') || 'Your wishlist is empty.'}</p>
                    <Link
                      href="/tours"
                      className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 font-semibold text-white no-underline transition-colors"
                    >
                      {t('explore_tours') || 'Explore Tours'}
                    </Link>
                  </div>
                ) : (
                  <div className="wishlist-grid">
                    {wishlistItems.map((item) => (
                      <div key={item.id} className="wishlist-card">
                        <Link href={`/tours/${item.tour.slug}`} className="wishlist-card-img-link">
                          <Image
                            src={item.tour.mainImage || '/images/placeholder.jpg'}
                            alt={item.tour.title}
                            width={320}
                            height={200}
                            style={{
                              width: '100%',
                              height: '180px',
                              objectFit: 'cover',
                              borderRadius: '14px 14px 0 0',
                            }}
                          />
                        </Link>
                        <div className="wishlist-card-body">
                          <Link href={`/tours/${item.tour.slug}`} className="wishlist-card-title">
                            {item.tour.title}
                          </Link>
                          <div className="wishlist-card-info">
                            {item.tour.location && (
                              <span>
                                <MapPin size={12} /> {item.tour.location.name}
                              </span>
                            )}
                            {item.tour.durationText && (
                              <span>
                                <Clock size={12} /> {item.tour.durationText}
                              </span>
                            )}
                          </div>
                          <div className="wishlist-card-footer">
                            <strong className="wishlist-price">
                              {formatPrice(item.tour.price)}
                            </strong>
                            <button
                              className="btn-text danger"
                              onClick={() => handleRemoveWishlist(item.tour.id)}
                            >
                              <Trash2 size={14} /> {t('remove') || 'Remove'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {voucherBooking && (
        <VoucherModal booking={voucherBooking} onClose={() => setVoucherBooking(null)} />
      )}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSuccess={() => {
            setReviewBooking(null);
            refreshBookings();
          }}
        />
      )}
      {rescheduleBooking && (
        <RescheduleModal
          booking={rescheduleBooking}
          onClose={() => setRescheduleBooking(null)}
          onSuccess={() => {
            setRescheduleBooking(null);
            refreshBookings();
          }}
        />
      )}

      <style jsx>{`
        .profile-page {
          max-width: 1400px;
          margin: 0 auto;
          padding: 0 0 6rem;
        }
        .profile-container {
          padding: 0 2rem;
          max-width: 1200px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 300px 1fr;
          gap: 3rem;
          align-items: start;
        }
        .profile-sidebar {
          background: white;
          border-radius: 24px;
          padding: 2.5rem;
          text-align: center;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
          position: sticky;
          top: 100px;
        }
        .profile-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary), #7c3aed);
          color: white;
          font-size: 2rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1rem;
        }
        .profile-avatar-wrapper {
          position: relative;
          width: 80px;
          margin: 0 auto 1rem;
        }
        .profile-avatar-img {
          width: 80px;
          height: 80px;
        }
        .avatar-upload-btn {
          position: absolute;
          bottom: 0;
          right: -4px;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          border: 2px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s;
        }
        .avatar-upload-btn:hover {
          transform: scale(1.1);
        }
        .avatar-upload-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .profile-name {
          font-size: 1.2rem;
          font-weight: 700;
          color: var(--secondary, #1e293b);
        }
        .profile-email {
          color: #94a3b8;
          font-size: 0.85rem;
          margin-top: 0.3rem;
        }
        .profile-nav {
          margin-top: 2rem;
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .profile-nav-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0.9rem 1.2rem;
          border: none;
          background: transparent;
          border-radius: 14px;
          font-size: 0.9rem;
          font-weight: 600;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s;
          text-decoration: none;
          text-align: left;
          width: 100%;
        }
        .profile-nav-btn:hover {
          background: #f8fafc;
          color: var(--primary);
        }
        .profile-nav-btn.active {
          background: rgba(89, 69, 174, 0.08);
          color: var(--primary);
        }
        .profile-nav-btn.logout {
          color: #ef4444;
          margin-top: 1rem;
        }
        .profile-nav-btn.logout:hover {
          background: #fef2f2;
        }
        .content-card {
          background: white;
          border-radius: 24px;
          padding: 2.5rem;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
        }
        .content-card h2 {
          font-size: 1.4rem;
          font-weight: 700;
          margin-bottom: 2rem;
          color: var(--secondary, #1e293b);
        }
        .form-group {
          margin-bottom: 1.5rem;
        }
        .form-group label {
          display: block;
          font-size: 0.85rem;
          font-weight: 600;
          color: #475569;
          margin-bottom: 0.5rem;
        }
        .form-group input {
          width: 100%;
          padding: 0.9rem 1rem;
          border: 2px solid #f1f5f9;
          border-radius: 14px;
          font-size: 0.95rem;
          outline: none;
          transition: border-color 0.2s;
        }
        .form-group input:focus {
          border-color: var(--primary);
        }
        .empty-state {
          text-align: center;
          padding: 3rem 0;
        }
        .empty-state p {
          color: #94a3b8;
          margin: 1rem 0 1.5rem;
          font-size: 1rem;
        }
        .bookings-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .booking-item {
          border: 1px solid #eef2f6;
          border-radius: 18px;
          padding: 1.5rem;
          transition: box-shadow 0.2s;
        }
        .booking-item:hover {
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
        }
        .booking-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }
        .booking-id strong {
          font-size: 0.95rem;
          color: var(--secondary, #1e293b);
        }
        .booking-date {
          display: block;
          font-size: 0.8rem;
          color: #94a3b8;
          margin-top: 2px;
        }
        .booking-meta {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .status-badge {
          padding: 4px 12px;
          border-radius: 30px;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .booking-total {
          font-size: 1.1rem;
          color: var(--primary);
        }
        .booking-items-preview {
          margin-top: 0.8rem;
          font-size: 0.9rem;
          color: #64748b;
        }
        .more-items {
          color: var(--primary);
          font-weight: 600;
          margin-left: 0.5rem;
        }
        .booking-actions {
          display: flex;
          gap: 1rem;
          margin-top: 1rem;
        }
        .btn-text {
          background: none;
          border: none;
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--primary);
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .btn-text.danger {
          color: #ef4444;
        }
        .booking-detail {
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid #f1f5f9;
        }
        .detail-item {
          display: flex;
          justify-content: space-between;
          padding: 0.6rem 0;
          font-size: 0.85rem;
          color: #64748b;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
        .reviews-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .review-item {
          border: 1px solid #eef2f6;
          border-radius: 18px;
          padding: 1.5rem;
          transition: box-shadow 0.2s;
        }
        .review-item:hover {
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
        }
        .review-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 0.8rem;
        }
        .review-tour-title {
          font-weight: 700;
          color: var(--secondary, #1e293b);
          text-decoration: none;
          font-size: 0.95rem;
        }
        .review-tour-title:hover {
          color: var(--primary);
        }
        .review-stars {
          display: flex;
          gap: 2px;
          margin-top: 4px;
        }
        .review-meta {
          display: flex;
          align-items: center;
          gap: 0.8rem;
        }
        .review-date {
          font-size: 0.8rem;
          color: #94a3b8;
        }
        .review-comment {
          margin-top: 0.8rem;
          font-size: 0.9rem;
          color: #64748b;
          line-height: 1.5;
        }
        .wishlist-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 1.5rem;
        }
        .wishlist-card {
          border: 1px solid #eef2f6;
          border-radius: 18px;
          overflow: hidden;
          transition: box-shadow 0.2s;
        }
        .wishlist-card:hover {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
        }
        .wishlist-card-img-link {
          display: block;
        }
        .wishlist-card-body {
          padding: 1rem 1.2rem 1.2rem;
        }
        .wishlist-card-title {
          font-weight: 700;
          color: var(--secondary, #1e293b);
          text-decoration: none;
          font-size: 0.95rem;
          display: block;
        }
        .wishlist-card-title:hover {
          color: var(--primary);
        }
        .wishlist-card-info {
          display: flex;
          gap: 1rem;
          margin-top: 0.5rem;
          font-size: 0.8rem;
          color: #94a3b8;
        }
        .wishlist-card-info span {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .wishlist-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 0.8rem;
        }
        .wishlist-price {
          font-size: 1.1rem;
          color: var(--primary);
        }
        @media (max-width: 768px) {
          .profile-container {
            grid-template-columns: 1fr;
          }
          .profile-sidebar {
            position: static;
          }
        }
      `}</style>
    </div>
  );
}
