'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { toursApi, bookingsApi, reviewsApi, postsApi, destinationsApi, locationsApi, galleryApi, newsletterApi, adminApi } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { toast } from '@/components/Toast';
import {
  LayoutDashboard, Map, CalendarCheck, Users, MessageSquare,
  Mail, Globe, ImageIcon, FileText, Home, Search, Plus,
  Edit3, Trash2, Copy, Eye, Star, MapPin, ChevronLeft, ChevronRight,
  DollarSign, TrendingUp, UserPlus, FileCheck, Upload, X as XIcon,
  Download, Filter, BarChart3, Link as LinkIcon, Shield
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

const screens = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tours', label: 'Manage Tours', icon: Map },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'newsletter', label: 'Subscribers', icon: Mail },
  { id: 'destinations', label: 'Destinations', icon: Globe },
  { id: 'posts', label: 'Our Blog', icon: FileText },
  { id: 'locations', label: 'Manage Locations', icon: MapPin },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

export default function AdminPage() {
  const router = useRouter();
  const { user, isAdmin, loading } = useAuth();
  const { formatPrice } = useCurrency();

  const [activeScreen, setActiveScreen] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [, setRefresh] = useState(0);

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

  // Destination modal
  const [destModalOpen, setDestModalOpen] = useState(false);
  const [destEditId, setDestEditId] = useState<string | null>(null);
  const [destName, setDestName] = useState('');
  const [destImage, setDestImage] = useState('');

  // Posts state
  const [postStatusFilter, setPostStatusFilter] = useState('all');
  const [postPage, setPostPage] = useState(0);

  // Booking filters
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingPaymentFilter, setBookingPaymentFilter] = useState('all');

  // Booking detail modal
  const [bookingDetail, setBookingDetail] = useState<any>(null);

  // Confirm delete modal
  const [confirmModal, setConfirmModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => { } });

  // Gallery Selection Modal
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galleryModalMode, setGalleryModalMode] = useState<'featured' | 'gallery' | 'location'>('featured');
  const [syncingRates, setSyncingRates] = useState(false);

  // Bulk actions
  const [selectedBookings, setSelectedBookings] = useState<Set<string>>(new Set());

  // Stats (sparkline + badge)
  const [dailyBookings, setDailyBookings] = useState<{ date: string; count: number }[]>([]);
  const [pendingBookingCount, setPendingBookingCount] = useState(0);

  const syncRates = async () => {
    setSyncingRates(true);
    try {
      const res = await fetch('/api/admin/sync-rates', { method: 'POST' });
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
    if (!user || !isAdmin) {
      router.push('/');
    }
  }, [user, isAdmin, router]);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && screens.some(s => s.id === hash)) {
      setActiveScreen(hash);
    }
  }, []);

  const switchScreen = useCallback((id: string) => {
    setActiveScreen(id);
    window.location.hash = id;
    setRefresh(r => r + 1);
  }, []);

  // Load all data from API
  const loadData = useCallback(async () => {
    try {
      const [toursRes, bookingsRes, usersRes, reviewsRes, postsRes, destsRes, locsRes, galleryRes, subsRes] = await Promise.all([
        toursApi.list({ limit: '20', page: String(tourPage) }).catch(() => ({ tours: [], pagination: { total: 0 } })),
        bookingsApi.list({ limit: '25', page: String(bookingPage) }).catch(() => ({ bookings: [], pagination: { total: 0 } })),
        adminApi.users({ limit: '20', page: String(userPage) }).catch(() => ({ users: [], pagination: { total: 0 } })),
        reviewsApi.list({ limit: '20', page: String(reviewPage) }).catch(() => ({ reviews: [], pagination: { total: 0 } })),
        postsApi.list({ limit: '20', page: String(postPage + 1) }).catch(() => ({ posts: [], pagination: { total: 0 } })),
        destinationsApi.list({ limit: '1000' }).catch(() => ({ destinations: [] })),
        locationsApi.list().catch(() => []),
        galleryApi.list({ limit: '1000' }).catch(() => ({ images: [] })),
        newsletterApi.list({ limit: '50', page: String(subscriberPage) }).catch(() => ({ subscribers: [], pagination: { total: 0 } })),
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
  }, [tourPage, bookingPage, userPage, reviewPage, postPage, subscriberPage]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const params: Record<string, string> = { limit: '50', page: String(auditPage) };
      if (auditActionFilter) params.action = auditActionFilter;
      if (auditTypeFilter) params.targetType = auditTypeFilter;
      const qs = '?' + new URLSearchParams(params).toString();
      const res = await fetch(`/api/admin/audit-logs${qs}`, { credentials: 'include' }).then(r => r.json());
      setAuditLogs(res.data || []);
      setAuditTotal(res.pagination?.total ?? 0);
    } catch {
      console.error('Failed to load audit logs');
    }
  }, [auditPage, auditActionFilter, auditTypeFilter]);

  useEffect(() => {
    if (user && isAdmin) {
      loadData();
      // Fetch stats for sparkline and badge
      fetch('/api/admin/stats', { credentials: 'include' })
        .then(r => r.json())
        .then(data => {
          if (data.data) {
            setDailyBookings(data.data.dailyBookings || []);
            setPendingBookingCount(data.data.bookings?.pending || 0);
          }
        })
        .catch(() => { });
    }
  }, [user, isAdmin, loadData]);

  useEffect(() => {
    if (user && isAdmin && activeScreen === 'audit') {
      loadAuditLogs();
    }
  }, [user, isAdmin, activeScreen, loadAuditLogs]);

  useEffect(() => {
    if (loading) return;
    if (user && !isAdmin) router.push('/');
  }, [user, isAdmin, loading, router]);

  if (loading || !user || !isAdmin) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ width: 48, height: 48, border: '3px solid #fee2e2', borderTopColor: '#309cc7', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#666' }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Data
  const totalRevenue = allBookings.reduce((s: number, b: any) => s + (b.totalPrice || b.total || 0), 0);

  // Search filter helper
  const matchesSearch = (text: string) => !searchQuery || text.toLowerCase().includes(searchQuery.toLowerCase());

  // Pagination helper
  const PaginationBar = ({ page, total, perPage, onPageChange }: { page: number; total: number; perPage: number; onPageChange: (p: number) => void }) => {
    const totalPages = Math.ceil(total / perPage);
    if (totalPages <= 1) return null;
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderTop: '1px solid #f1f5f9' }}>
        <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Showing {Math.min((page - 1) * perPage + 1, total)}–{Math.min(page * perPage, total)} of {total}</span>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn-icon" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft size={16} /></button>
          <span style={{ padding: '6px 12px', fontSize: '0.85rem', fontWeight: 600 }}>{page} / {totalPages}</span>
          <button className="btn-icon" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>
    );
  };

  // CSV export helper
  const exportCSV = (filename: string, headers: string[], rows: string[][]) => {
    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    toast(`${filename} exported!`, 'success');
  };

  // Confirm delete helper
  const askConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({ open: true, title, message, onConfirm });
  };

  // Change booking status via dropdown
  const changeBookingStatus = async (id: string, newStatus: string) => {
    try {
      await bookingsApi.updateStatus(id, newStatus);
      toast(`Booking status → ${newStatus}`, 'success');
      loadData();
    } catch { toast('Failed to update status', 'error'); }
  };

  // Bulk booking actions
  const toggleBookingSelection = (id: string) => {
    setSelectedBookings(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAllBookings = (bookingIds: string[]) => {
    setSelectedBookings(prev => {
      const allSelected = bookingIds.every(id => prev.has(id));
      if (allSelected) return new Set();
      return new Set(bookingIds);
    });
  };

  const bulkUpdateBookings = async (status: string) => {
    if (selectedBookings.size === 0) return;
    try {
      await Promise.all([...selectedBookings].map(id => bookingsApi.updateStatus(id, status)));
      toast(`${selectedBookings.size} booking(s) → ${status}`, 'success');
      setSelectedBookings(new Set());
      loadData();
    } catch { toast('Bulk update failed', 'error'); }
  };

  // SVG Sparkline component
  const Sparkline = ({ data, width = 140, height = 40 }: { data: { date: string; count: number }[]; width?: number; height?: number }) => {
    if (!data.length) return null;
    const max = Math.max(...data.map(d => d.count), 1);
    const points = data.map((d, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - (d.count / max) * height;
      return `${x},${y}`;
    }).join(' ');
    const areaPoints = `0,${height} ${points} ${width},${height}`;
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        <polygon points={areaPoints} fill="rgba(89,69,174,0.1)" />
        <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          const x = (i / (data.length - 1)) * width;
          const y = height - (d.count / max) * height;
          return <circle key={i} cx={x} cy={y} r="3" fill="var(--primary)" />;
        })}
      </svg>
    );
  };

  // Admin Reply to Review
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyReviewId, setReplyReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const openReplyModal = (review: any) => {
    setReplyReviewId(review.id);
    setReplyText(review.adminReply || '');
    setReplyModalOpen(true);
  };

  const submitReply = async () => {
    if (!replyReviewId) return;
    try {
      await reviewsApi.update(replyReviewId, { adminReply: replyText });
      toast('Reply posted successfully!', 'success');
      setReplyModalOpen(false);
      loadData();
    } catch { toast('Failed to post reply', 'error'); }
  };

  // Locations state
  const [locEditId, setLocEditId] = useState<string | null>(null);
  const [locName, setLocName] = useState('');
  const [locImage, setLocImage] = useState('');

  const saveLocation = async () => {
    if (!locName.trim()) {
      toast('Location name is required', 'error');
      return;
    }
    if (!locImage.trim()) {
      toast('Location image is required', 'error');
      return;
    }
    try {
      if (locEditId) {
        await locationsApi.update(locEditId, { name: locName.trim(), image: locImage.trim() });
        toast('Location updated!', 'success');
      } else {
        await locationsApi.create({ name: locName.trim(), image: locImage.trim() });
        toast('Location added!', 'success');
      }
      setLocEditId(null);
      setLocName('');
      setLocImage('');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to save location', 'error');
    }
  };

  const deleteLocation = (id: string) => {
    askConfirm('Delete Location?', 'Are you sure you want to delete this location? It will be removed from future selections.', async () => {
      try {
        await locationsApi.delete(id);
        toast('Location deleted', 'success');
        loadData();
      } catch { toast('Failed to delete location', 'error'); }
    });
  };


  return (
    <div className="admin-wrapper">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <Image src="/logolar/SealandLogo.png" alt="SeaLand" width={120} height={40} style={{ objectFit: 'contain' }} />
          <span className="admin-badge">ADMIN</span>
        </div>
        <nav className="sidebar-nav">
          {screens.map((s) => (
            <div key={s.id}>
              <button
                className={`nav-item ${activeScreen === s.id ? 'active' : ''}`}
                onClick={() => {
                  if (s.id === 'gallery') {
                    router.push('/admin/add-gallery');
                  } else {
                    switchScreen(s.id);
                  }
                }}
              >
                <s.icon size={18} />
                <span>{s.label}</span>
                {s.id === 'bookings' && pendingBookingCount > 0 && (
                  <span className="nav-badge">{pendingBookingCount}</span>
                )}
              </button>
            </div>
          ))}
          <div className="nav-divider" />
          <Link href="/" className="nav-item logout">
            <Home size={18} />
            <span>Back to Site</span>
          </Link>
        </nav>
      </aside>

      {/* Main */}
      <main className="admin-main">
        {/* Topbar */}
        <header className="admin-topbar">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search bookings, tours, users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="admin-profile">
            <div className="admin-info">
              <strong>{user.name}</strong>
              <span>Super Admin</span>
            </div>
            <div className="admin-avatar">{user.name?.charAt(0).toUpperCase()}</div>
          </div>
        </header>

        <div className="admin-content">
          {/* OVERVIEW */}
          {activeScreen === 'overview' && (
            <section>
              <div className="screen-header row">
                <div>
                  <h1>Executive Overview</h1>
                  <p>Welcome back, here&apos;s what&apos;s happening with SeaLand today.</p>
                </div>
                <button className="btn btn-primary" onClick={syncRates} disabled={syncingRates} style={{ gap: '0.5rem' }}>
                  <DollarSign size={16} /> {syncingRates ? 'Syncing...' : 'Sync Rates'}
                </button>
              </div>
              <div className="stats-grid">
                <StatCard icon={<DollarSign />} label="Total Revenue" value={formatPrice(totalRevenue)} color="purple" />
                <StatCard icon={<TrendingUp />} label="Total Bookings" value={String(allBookings.length)} color="blue" />
                <StatCard icon={<MessageSquare />} label="Reviews" value={String(reviews.length)} color="orange" />
                <StatCard icon={<UserPlus />} label="Users" value={String(users.length)} color="green" />
                <StatCard icon={<FileCheck />} label="Published" value={String(posts.filter((p: any) => p.status === 'published').length)} color="purple" />
                <StatCard icon={<Mail />} label="Subscribers" value={String(subscribers.length)} color="blue" />
              </div>

              {/* Sparkline Chart - Last 7 Days */}
              {dailyBookings.length > 0 && (
                <div className="data-card" style={{ marginTop: '2rem', padding: '1.5rem 2rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--secondary)', margin: 0 }}>Bookings — Last 7 Days</h3>
                      <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '4px 0 0' }}>
                        {dailyBookings.reduce((s, d) => s + d.count, 0)} total bookings this week
                      </p>
                    </div>
                    <Sparkline data={dailyBookings} width={200} height={50} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8' }}>
                    {dailyBookings.map((d, i) => (
                      <span key={i} style={{ textAlign: 'center' }}>
                        <strong style={{ display: 'block', color: 'var(--secondary)', fontSize: '0.85rem' }}>{d.count}</strong>
                        {d.date}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="data-card" style={{ marginTop: '2rem' }}>
                <div className="card-header">
                  <h2>Recent Bookings</h2>
                  <button className="btn-text" onClick={() => switchScreen('bookings')}>View All</button>
                </div>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr><th>Order / Customer</th><th>Tour</th><th>Date</th><th>Total</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {allBookings.slice(0, 5).map((b: any) => {
                        return (
                          <tr key={b.id}>
                            <td><strong>{b.orderId || `#${String(b.id).slice(-6)}`}</strong><br /><small>{b.user?.name || 'Guest'}</small></td>
                            <td>{b.tour?.title || 'Unknown'}</td>
                            <td>{b.date ? new Date(b.date).toLocaleDateString() : 'N/A'}</td>
                            <td>{formatPrice(b.totalPrice || 0)}</td>
                            <td>
                              <select className={`status-select-inline ${b.status?.toLowerCase()}`} value={b.status} onChange={e => changeBookingStatus(b.id, e.target.value)}>
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Cancelled">Cancelled</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                      {allBookings.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center' }}>No bookings found</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overview-grid" style={{ marginTop: '2rem' }}>
                <div className="data-card">
                  <div className="card-header"><h2>Top Tours</h2></div>
                  <div className="mini-list">
                    {[...tours].sort((a: any, b: any) => (b.reviewCount || 0) - (a.reviewCount || 0)).slice(0, 4).map((t: any) => (
                      <div key={t.id} className="mini-item">
                        <img src={t.mainImage || t.image} alt="" />
                        <div className="mini-info">
                          <h4>{t.title}</h4>
                          <span>{t.reviewCount || 0} Reviews &bull; {t.rating} ★</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="data-card">
                  <div className="card-header"><h2>Latest Feedback</h2></div>
                  <div className="feedback-list">
                    {[...reviews].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 3).map((r: any) => {
                      const txt = r.content || '';
                      return (
                        <div key={r.id} className="feedback-card">
                          <div className="fb-header">
                            <strong>{r.user?.name || 'Anonymous'}</strong>
                            <div className="stars">{Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} size={12} fill={i < r.overallRating ? '#ffb800' : 'none'} color={i < r.overallRating ? '#ffb800' : '#cbd5e1'} />
                            ))}</div>
                          </div>
                          <p>&ldquo;{txt.length > 80 ? txt.substring(0, 80) + '...' : txt}&rdquo;</p>
                        </div>
                      );
                    })}
                    {reviews.length === 0 && <p style={{ color: '#94a3b8' }}>No feedback yet.</p>}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TOURS */}
          {activeScreen === 'tours' && (
            <section>
              <div className="screen-header row">
                <div><h1>Tour Inventory</h1><p>Manage your fleet of luxury cruises and city tours.</p></div>
                <Link href="/admin/add-tour" className="btn btn-primary"><Plus size={16} /> Add New Tour</Link>
              </div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Tour</th><th>Status</th><th>Category</th><th>Location</th><th>Price</th><th>Rating</th><th>Actions</th></tr></thead>
                    <tbody>
                      {tours.filter((t: any) => matchesSearch(t.title + (t.category?.name || '') + (t.location?.name || ''))).map((t: any) => (
                        <tr key={t.id}>
                          <td>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}>ID: {t.refCode || t.id}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={t.mainImage || t.image} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                              <strong>{t.title}</strong>
                            </div>
                          </td>
                          <td>
                            <span className={`badge-tag status-${t.status || 'active'}`}>
                              {(t.status || 'active').toUpperCase()}
                            </span>
                          </td>
                          <td><span className="badge-tag">{t.category?.name || 'N/A'}</span></td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748b' }}><MapPin size={14} />{t.location?.name || 'N/A'}</span></td>
                          <td style={{ fontWeight: 700 }}>{formatPrice(t.price)}</td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ffb800' }}><Star size={14} fill="#ffb800" />{t.rating}</span></td>
                          <td>
                            <div className="action-btns">
                              <Link href={`/admin/add-tour?id=${t.id}`} className="btn-icon" title="Edit"><Edit3 size={16} /></Link>
                              <button className="btn-icon" title="Clone" onClick={async () => { await cloneTour(t.id); toast('Tour cloned!', 'success'); loadData(); }}><Copy size={16} /></button>
                              <button className="btn-icon delete" title="Delete" onClick={() => askConfirm('Delete Tour', `Are you sure you want to delete "${t.title}"? This action cannot be undone.`, async () => { try { await toursApi.delete(t.id); toast('Tour deleted', 'success'); loadData(); } catch { toast('Failed to delete tour', 'error'); } })}><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {tours.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No products found.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={tourPage} total={tourTotal} perPage={20} onPageChange={setTourPage} />
              </div>
            </section>
          )}

          {/* BOOKINGS */}
          {activeScreen === 'bookings' && (
            <section>
              <div className="screen-header row">
                <div><h1>All Bookings</h1><p>Track every reservation and customer engagement.</p></div>
                <button className="btn btn-primary" onClick={() => {
                  const rows = allBookings.map((b: any) => {
                    const item = b.items?.[0];
                    return [b.orderId || b.id, b.user?.name || '', b.user?.email || '', b.tour?.title || '', b.date || '', b.totalPrice || 0, b.paymentStatus === 'PAID' ? 'Paid' : 'Unpaid', b.status];
                  });
                  exportCSV('bookings.csv', ['Order', 'Customer', 'Email', 'Tour', 'Date', 'Total', 'Payment', 'Status'], rows);
                }}><Download size={16} /> Export CSV</button>
              </div>

              {/* Filters */}
              <div className="filter-bar">
                <div className="filter-group">
                  <Filter size={16} />
                  {['all', 'Pending', 'Confirmed', 'Cancelled', 'Rejected'].map(st => (
                    <button key={st} className={`filter-btn ${bookingStatusFilter === st ? 'active' : ''}`}
                      onClick={() => setBookingStatusFilter(st)}
                    >{st === 'all' ? 'All Status' : st}
                      <span className="filter-count">{st === 'all' ? allBookings.length : allBookings.filter((b: any) => b.status === st).length}</span>
                    </button>
                  ))}
                </div>
                <div className="filter-group">
                  {['all', 'paid', 'unpaid'].map(pf => (
                    <button key={pf} className={`filter-btn ${bookingPaymentFilter === pf ? 'active' : ''}`}
                      onClick={() => setBookingPaymentFilter(pf)}
                    >{pf === 'all' ? 'All Payment' : pf === 'paid' ? '✓ Paid' : '✗ Unpaid'}</button>
                  ))}
                </div>
              </div>

              {/* Bulk Action Bar */}
              {selectedBookings.size > 0 && (
                <div className="bulk-bar">
                  <span>{selectedBookings.size} booking(s) selected</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-sm" style={{ background: '#166534', color: 'white' }} onClick={() => bulkUpdateBookings('Confirmed')}>✓ Confirm</button>
                    <button className="btn btn-sm" style={{ background: '#92400e', color: 'white' }} onClick={() => bulkUpdateBookings('Rejected')}>✗ Reject</button>
                    <button className="btn btn-sm" style={{ background: '#991b1b', color: 'white' }} onClick={() => bulkUpdateBookings('Cancelled')}>Cancel</button>
                    <button className="btn btn-sm" style={{ background: '#64748b', color: 'white' }} onClick={() => setSelectedBookings(new Set())}>Deselect</button>
                  </div>
                </div>
              )}

              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr>
                      <th style={{ width: 40 }}>
                        <input type="checkbox"
                          checked={allBookings.length > 0 && allBookings.every((b: any) => selectedBookings.has(b.id))}
                          onChange={() => toggleAllBookings(allBookings.map((b: any) => b.id))}
                        />
                      </th>
                      <th>Order</th><th>Customer</th><th>Tour</th><th>Date</th><th>People</th><th>Total</th><th>Payment</th><th>Status</th><th>Detail</th>
                    </tr></thead>
                    <tbody>
                      {(() => {
                        let filtered = allBookings.filter((b: any) => matchesSearch((b.orderId || '') + (b.user?.name || '') + (b.tour?.title || '')));
                        if (bookingStatusFilter !== 'all') filtered = filtered.filter((b: any) => b.status === bookingStatusFilter);
                        if (bookingPaymentFilter === 'paid') filtered = filtered.filter((b: any) => b.paymentStatus === 'PAID');
                        if (bookingPaymentFilter === 'unpaid') filtered = filtered.filter((b: any) => b.paymentStatus !== 'PAID');
                        return filtered.map((b: any) => {
                          const guests = (b.adultCount || 0) + (b.childCount || 0);
                          const paid = b.paymentStatus === 'PAID';
                          return (
                            <tr key={b.id} className="clickable-row">
                              <td><input type="checkbox" checked={selectedBookings.has(b.id)} onChange={() => toggleBookingSelection(b.id)} /></td>
                              <td style={{ fontWeight: 'bold' }}>{b.orderId || `#${String(b.id).slice(-6)}`}</td>
                              <td><strong>{b.user?.name || 'Guest'}</strong><br /><small style={{ color: '#666' }}>{b.user?.email}</small></td>
                              <td><strong>{b.tour?.title || 'Unknown'}</strong></td>
                              <td>{b.date ? new Date(b.date).toLocaleDateString() : 'N/A'}</td>
                              <td>{guests}</td>
                              <td><strong style={{ color: 'var(--secondary)' }}>{formatPrice(b.totalPrice || 0)}</strong></td>
                              <td>
                                <span className={`payment-badge ${paid ? 'paid' : 'unpaid'}`}
                                  onClick={async (e) => { e.stopPropagation(); const newPayStatus = paid ? 'PENDING' : 'PAID'; try { await bookingsApi.updatePayment(b.id, newPayStatus); toast(paid ? 'Marked as unpaid' : 'Marked as paid', 'success'); loadData(); } catch { toast('Failed to update payment', 'error'); } }}
                                >{paid ? 'PAID' : 'UNPAID'}</span>
                              </td>
                              <td>
                                <select className={`status-select-inline ${b.status?.toLowerCase()}`} value={b.status} onClick={e => e.stopPropagation()} onChange={e => changeBookingStatus(b.id, e.target.value)}>
                                  <option value="Pending">Pending</option>
                                  <option value="Confirmed">Confirmed</option>
                                  <option value="Cancelled">Cancelled</option>
                                  <option value="Rejected">Rejected</option>
                                </select>
                              </td>
                              <td><button className="btn-icon" title="View Details" onClick={() => setBookingDetail(b)}><Eye size={16} /></button></td>
                            </tr>
                          );
                        });
                      })()}
                      {allBookings.length === 0 && <tr><td colSpan={10} className="empty-state"><BarChart3 size={40} /><span>No bookings yet</span></td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={bookingPage} total={bookingTotal} perPage={25} onPageChange={setBookingPage} />
              </div>
            </section>
          )}

          {/* USERS */}
          {activeScreen === 'users' && (
            <section>
              <div className="screen-header row">
                <div><h1>User Management</h1><p>Monitor registered accounts.</p></div>
                <button className="btn btn-primary" onClick={() => {
                  const rows = users.map((u: any) => [
                    u.name || '', u.email || '', u.role || 'CUSTOMER',
                    u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
                    u._count?.bookings || 0
                  ]);
                  exportCSV('users.csv', ['Name', 'Email', 'Role', 'Joined', 'Bookings'], rows);
                }}><Download size={16} /> Export CSV</button>
              </div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Name / Email</th><th>Role</th><th>Change Role</th><th>Joined</th><th>Bookings</th><th>Status</th></tr></thead>
                    <tbody>
                      {users.filter((u: any) => matchesSearch(u.name + u.email)).map((u: any) => {
                        const role = u.role || 'User';
                        return (
                          <tr key={u.id}>
                            <td><strong>{u.name}</strong><br /><small style={{ color: '#64748b' }}>{u.email}</small></td>
                            <td><span className="badge-tag" style={{ background: role === 'ADMIN' ? '#f0fdf4' : '#f8fafc', color: role === 'ADMIN' ? '#166534' : '#64748b' }}>{role.toUpperCase()}</span></td>
                            <td>
                              <select
                                defaultValue={role}
                                onChange={async (e) => { try { await adminApi.updateUserRole(u.id, e.target.value); loadData(); } catch { toast('Failed to update role', 'error'); } }}
                                style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.8rem' }}
                              >
                                <option value="CUSTOMER">Customer</option>
                                <option value="GUIDE">Guide</option>
                                <option value="ADMIN">Admin</option>
                              </select>
                            </td>
                            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</td>
                            <td>{u._count?.bookings || 0} Bookings</td>
                            <td><span className="status-badge confirmed">Active</span></td>
                          </tr>
                        );
                      })}
                      {users.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center' }}>No users yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={userPage} total={userTotal} perPage={20} onPageChange={setUserPage} />
              </div>
            </section>
          )}

          {/* REVIEWS */}
          {activeScreen === 'reviews' && (
            <section>
              <div className="screen-header"><h1>Customer Reviews</h1><p>Read and manage feedback.</p></div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Tour</th><th>Customer</th><th>Rating</th><th>Review</th><th>Date</th><th>Actions</th></tr></thead>
                    <tbody>
                      {reviews.filter((r: any) => matchesSearch((r.user?.name || '') + (r.content || ''))).map((r: any) => {
                        const tour = tours.find((t: any) => t.id === r.tourId);
                        return (
                          <tr key={r.id}>
                            <td style={{ minWidth: '150px' }}>
                              <strong>{tour ? tour.title : (r.tour?.title || 'Deleted Tour')}</strong>
                              {(tour || r.tour) && (
                                <Link
                                  href={`/tours/${tour?.slug || r.tour?.slug || r.tourId}`}
                                  target="_blank"
                                  style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: 'var(--primary)', textDecoration: 'none', marginTop: 4, fontWeight: 500 }}
                                >
                                  <LinkIcon size={12} /> View Tour
                                </Link>
                              )}
                            </td>
                            <td>
                              <strong>{r.user?.name || 'Anonymous'}</strong>
                              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Verified Buyer</div>
                            </td>
                            <td>
                              <div style={{ display: 'inline-flex', alignItems: 'center', background: '#fffbeb', color: '#d97706', padding: '2px 8px', borderRadius: 12, fontSize: '0.85rem', fontWeight: 700, border: '1px solid #fde68a' }}>
                                {r.overallRating} <Star size={12} fill="currentColor" style={{ marginLeft: 4 }} />
                              </div>
                            </td>
                            <td>
                              <div style={{ maxWidth: 350, fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
                                {r.content}
                              </div>
                              {/* Customer Uploaded Images Thumbnail */}
                              {r.images && r.images.length > 0 && (
                                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                                  {r.images.map((img: string, idx: number) => (
                                    <img
                                      key={idx}
                                      src={img}
                                      alt="User attachment"
                                      style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '1px solid #e2e8f0' }}
                                    />
                                  ))}
                                </div>
                              )}
                            </td>
                            <td style={{ minWidth: '100px' }}>
                              <small style={{ color: '#64748b' }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</small>
                              {r.adminReply && <div style={{ fontSize: '0.75rem', color: 'var(--primary)', marginTop: 4, fontWeight: 600 }}>Replied by Admin</div>}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                  className="btn-icon"
                                  style={{ background: r.isFeatured ? '#fef3c7' : '#f8fafc', color: r.isFeatured ? '#d97706' : '#94a3b8' }}
                                  onClick={async () => {
                                    try {
                                      await reviewsApi.update(r.id, { isFeatured: !r.isFeatured });
                                      toast(r.isFeatured ? 'Review removed from homepage' : 'Review Featured!', 'success');
                                      loadData();
                                    } catch { toast('Failed to update review', 'error'); }
                                  }}
                                  title={r.isFeatured ? "Remove from Homepage" : "Feature on Homepage"}
                                >
                                  <Star size={16} fill={r.isFeatured ? 'currentColor' : 'none'} />
                                </button>
                                <button className="btn-icon" style={{ color: 'var(--primary)', background: '#f0f9ff' }} onClick={() => openReplyModal(r)} title="Reply">
                                  <MessageSquare size={16} />
                                </button>
                                <button className="btn-icon delete" style={{ background: '#fef2f2' }} onClick={() => askConfirm('Delete Review', `Delete this review by ${r.userName || r.user?.name}?`, async () => { try { await reviewsApi.delete(r.id); toast('Review deleted', 'success'); loadData(); } catch { toast('Failed to delete review', 'error'); } })} title="Delete">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {reviews.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No reviews yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={reviewPage} total={reviewTotal} perPage={20} onPageChange={setReviewPage} />
              </div>
            </section>
          )}

          {/* NEWSLETTER */}
          {activeScreen === 'newsletter' && (
            <section>
              <div className="screen-header row">
                <div><h1>Newsletter Subscribers</h1><p>Collect and export emails.</p></div>
                <button className="btn btn-primary" onClick={() => {
                  const all = subscribers.map((s: any) => s.email).join(', ');
                  navigator.clipboard.writeText(all);
                  toast('All emails copied!', 'success');
                }}>
                  <Copy size={16} /> Copy All
                </button>
                <button className="btn btn-primary" style={{ background: '#1e293b' }} onClick={() => {
                  exportCSV('subscribers.csv', ['Email', 'Date'], subscribers.map((s: any) => [s.email, new Date(s.createdAt || s.date).toLocaleDateString()]));
                }}>
                  <Download size={16} /> Export CSV
                </button>
              </div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Email</th><th>Date</th><th>Actions</th></tr></thead>
                    <tbody>
                      {[...subscribers].sort((a: any, b: any) => new Date(b.createdAt || b.date || 0).getTime() - new Date(a.createdAt || a.date || 0).getTime()).map((sub: any) => (
                        <tr key={sub.id || sub.email}>
                          <td><strong>{sub.email}</strong></td>
                          <td>{new Date(sub.createdAt || sub.date).toLocaleDateString()}</td>
                          <td>
                            <button className="btn-icon" onClick={() => { navigator.clipboard.writeText(sub.email); }} title="Copy"><Copy size={14} /></button>
                            <button className="btn-icon delete" onClick={() => askConfirm('Remove Subscriber', `Remove ${sub.email} from newsletter?`, async () => { try { await newsletterApi.unsubscribe(sub.email); toast('Subscriber removed', 'success'); loadData(); } catch { toast('Failed to remove subscriber', 'error'); } })} title="Delete"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))}
                      {subscribers.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '3rem' }}>No subscribers yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={subscriberPage} total={subscriberTotal} perPage={50} onPageChange={setSubscriberPage} />
              </div>
            </section>
          )}

          {/* DESTINATIONS */}
          {activeScreen === 'destinations' && (
            <section>
              <div className="screen-header row">
                <div><h1>Manage Destinations</h1><p>Customize homepage popular destinations.</p></div>
                <button className="btn btn-primary" onClick={() => openDestModal()}>
                  <Plus size={16} /> Add New Destination
                </button>
              </div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Destination</th><th>Tours</th><th>Actions</th></tr></thead>
                    <tbody>
                      {destinations.map((d: any) => {
                        const count = d.tourCount || tours.filter((t: any) => (t.location?.name || '').toLowerCase().includes(d.name.toLowerCase())).length;
                        return (
                          <tr key={d.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <img src={d.image} alt="" style={{ width: 50, height: 50, borderRadius: 10, objectFit: 'cover' }} />
                                <strong>{d.name}</strong>
                              </div>
                            </td>
                            <td><span className="badge-tag">{count}+ TOURS</span></td>
                            <td>
                              <div className="action-btns">
                                <button className="btn-icon" onClick={() => openDestModal(d.id)}><Edit3 size={16} /></button>
                                <button className="btn-icon delete" onClick={() => askConfirm('Delete Destination', `Delete "${d.name}"? This cannot be undone.`, async () => { try { await destinationsApi.delete(d.id); toast('Destination deleted', 'success'); loadData(); } catch { toast('Failed to delete destination', 'error'); } })}><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {destinations.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '3rem' }}>No destinations.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Destination Modal */}
              {destModalOpen && (
                <div className="modal-overlay" onClick={() => setDestModalOpen(false)}>
                  <div className="modal-box" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h2>{destEditId ? 'Edit Destination' : 'Add New Destination'}</h2>
                      <button className="btn-icon" onClick={() => setDestModalOpen(false)}><XIcon size={18} /></button>
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); saveDest(); }}>
                      <div className="form-group">
                        <label>Destination Name</label>
                        <input type="text" value={destName} onChange={e => setDestName(e.target.value)} required placeholder="e.g., Istanbul" />
                      </div>
                      <div className="form-group">
                        <label>Image URL</label>
                        <input type="text" value={destImage} onChange={e => setDestImage(e.target.value)} required placeholder="https://..." />
                      </div>
                      <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                        {destEditId ? 'Update' : 'Add'} Destination
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* GALLERY */}
          {activeScreen === 'gallery' && (
            <section>
              <div className="screen-header row">
                <div><h1>Media Gallery</h1><p>Manage images used across the site.</p></div>
                <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                  <Upload size={16} /> Upload Images
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    multiple
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const file of files) {
                        const reader = new FileReader();
                        reader.onload = async (ev) => {
                          const url = ev.target?.result as string;
                          try {
                            await galleryApi.create({
                              url,
                              alt: file.name,
                              category: 'General'
                            });
                            loadData();
                          } catch { toast('Failed to upload image', 'error'); }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>
              <div className="data-card" style={{ padding: '2rem' }}>
                <div className="gallery-grid">
                  {gallery.map((item: any) => (
                    <div key={item.id} className="gallery-card">
                      <img src={item.url} alt="" />
                      <div className="gallery-overlay">
                        <button className="btn-icon delete" onClick={async () => {
                          if (confirm('Delete this image?')) {
                            try {
                              await galleryApi.delete(item.id);
                              loadData();
                            } catch { toast('Failed to delete image', 'error'); }
                          }
                        }}><Trash2 size={18} /></button>
                      </div>
                    </div>
                  ))}
                  {gallery.length === 0 && <div className="empty-gallery">No images in gallery yet.</div>}
                </div>
              </div>
            </section>
          )}

          {/* POSTS */}
          {activeScreen === 'posts' && (
            <section>
              <div className="screen-header row">
                <div><h1>Blog Management</h1><p>Manage posts, pages, and SEO.</p></div>
                <Link href="/admin/add-post" className="btn btn-primary"><Plus size={16} /> Add New Post</Link>
              </div>

              {/* Tabs */}
              <div className="post-tabs">
                {['all', 'published', 'draft', 'trashed'].map(st => (
                  <button
                    key={st}
                    className={`tab-btn ${postStatusFilter === st ? 'active' : ''}`}
                    onClick={() => { setPostStatusFilter(st); setPostPage(0); }}
                  >
                    {st.charAt(0).toUpperCase() + st.slice(1)}
                    <span className="count">
                      {st === 'all' ? posts.length : posts.filter((p: any) => p.status === st).length}
                    </span>
                  </button>
                ))}
              </div>

              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Title</th><th>Author</th><th>Status</th><th>Date</th><th>SEO</th><th>Actions</th></tr></thead>
                    <tbody>
                      {(() => {
                        let filtered = [...posts];
                        if (postStatusFilter !== 'all') filtered = filtered.filter((p: any) => p.status === postStatusFilter);
                        const start = postPage * 10;
                        const paginated = filtered.slice(start, start + 10);
                        return paginated.map((post: any) => (
                          <tr key={post.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                {post.image && <img src={post.image} alt="" style={{ width: 50, height: 50, borderRadius: 10, objectFit: 'cover' }} />}
                                <div>
                                  <strong>{post.title}</strong>
                                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>/{post.slug}</div>
                                </div>
                              </div>
                            </td>
                            <td>{post.author}</td>
                            <td><strong>{post.status?.toUpperCase()}</strong></td>
                            <td>{post.date}</td>
                            <td><span className={`seo-badge ${post.seo_score || 'needs_improvement'}`}>{(post.seo_score || 'N/A').toUpperCase()}</span></td>
                            <td>
                              <div className="action-btns">
                                <Link href={`/admin/add-post?slug=${post.slug}`} className="btn-icon" title="Edit"><Edit3 size={16} /></Link>
                                <button className="btn-icon" title="Duplicate" onClick={async () => { await duplicatePost(post.slug); loadData(); }}><Copy size={16} /></button>
                                <button className="btn-icon delete" title="Trash" onClick={async () => { await trashPost(post.slug); loadData(); }}><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </tr>
                        ));
                      })()}
                      {posts.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No posts found.</td></tr>}
                    </tbody>
                  </table>
                </div>
                {/* Pagination */}
                {(() => {
                  const filtered = postStatusFilter === 'all' ? posts : posts.filter((p: any) => p.status === postStatusFilter);
                  const totalPages = Math.ceil(filtered.length / 10);
                  if (totalPages <= 1) return null;
                  return (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', padding: '1rem' }}>
                      <button className="btn-icon" disabled={postPage === 0} onClick={() => setPostPage(p => p - 1)}><ChevronLeft size={16} /></button>
                      <span style={{ padding: '8px 12px', fontSize: '0.85rem' }}>{postPage + 1} / {totalPages}</span>
                      <button className="btn-icon" disabled={postPage >= totalPages - 1} onClick={() => setPostPage(p => p + 1)}><ChevronRight size={16} /></button>
                    </div>
                  );
                })()}
              </div>
            </section>
          )}

          {/* MANAGE LOCATIONS */}
          {activeScreen === 'locations' && (
            <section>
              <div className="screen-header row">
                <div>
                  <h1>Manage Locations</h1>
                  <p>Add and manage locations available for tours and blog posts.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '2rem', alignItems: 'start' }}>
                <div className="data-card">
                  <div className="table-wrapper">
                    <table>
                      <thead><tr><th>ID</th><th>Image</th><th>Location Name</th><th>Actions</th></tr></thead>
                      <tbody>
                        {locations.map((loc: any) => (
                          <tr key={loc.id}>
                            <td style={{ color: '#94a3b8' }}>#{loc.id}</td>
                            <td>
                              {loc.image ? <img src={loc.image} alt={loc.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} /> : <div style={{ width: 40, height: 40, borderRadius: 8, background: '#e2e8f0' }} />}
                            </td>
                            <td><strong>{loc.name}</strong></td>
                            <td>
                              <div className="action-btns">
                                <button className="btn-icon" onClick={() => { setLocEditId(loc.id); setLocName(loc.name); setLocImage(loc.image || ''); }}><Edit3 size={16} /></button>
                                <button className="btn-icon delete" onClick={() => deleteLocation(loc.id)}><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {locations.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center' }}>No locations found.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="data-card" style={{ background: '#f8fafc', position: 'sticky', top: 100 }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>{locEditId ? 'Edit Location' : 'Add New Location'}</h3>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Location Name</label>
                    <input
                      type="text"
                      style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: 12, border: '1px solid #eef2f6', outline: 'none' }}
                      placeholder="e.g. Istanbul"
                      value={locName}
                      onChange={e => setLocName(e.target.value)}
                    />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Location Image</label>
                    {locImage ? (
                      <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden', marginBottom: '0.5rem' }}>
                        <img src={locImage} alt="Selected" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                          onClick={() => setLocImage('')}
                          style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.5)', border: 'none', color: 'white', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                        >
                          <XIcon size={14} />
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{ width: '100%', aspectRatio: '16/9', borderRadius: 12, border: '2px dashed #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b', cursor: 'pointer' }}
                        onClick={() => { setGalleryModalMode('location'); setIsGalleryModalOpen(true); }}
                      >
                        <ImageIcon size={24} style={{ marginBottom: 8 }} />
                        <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>Select from Gallery</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={saveLocation} style={{ flex: 1, padding: '0.8rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' }}>
                      {locEditId ? 'Update' : 'Add Location'}
                    </button>
                    {locEditId && (
                      <button onClick={() => { setLocEditId(null); setLocName(''); setLocImage(''); }} style={{ padding: '0.8rem', background: 'white', color: '#64748b', border: '1px solid #eef2f6', borderRadius: 12, fontWeight: 600, cursor: 'pointer' }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* AUDIT LOGS */}
          {activeScreen === 'audit' && (
            <section>
              <div className="screen-header">
                <div><h1>Audit Logs</h1><p>Track all administrative actions and changes.</p></div>
              </div>

              <div className="filter-bar">
                <div className="filter-group">
                  <Filter size={16} />
                  {['all', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map(act => (
                    <button key={act} className={`filter-btn ${auditActionFilter === (act === 'all' ? '' : act) ? 'active' : ''}`}
                      onClick={() => setAuditActionFilter(act === 'all' ? '' : act)}
                    >{act === 'all' ? 'All Actions' : act}</button>
                  ))}
                </div>
                <div className="filter-group">
                  {['all', 'USER', 'TOUR', 'BOOKING', 'REVIEW', 'POST', 'SETTING'].map(tt => (
                    <button key={tt} className={`filter-btn ${auditTypeFilter === (tt === 'all' ? '' : tt) ? 'active' : ''}`}
                      onClick={() => setAuditTypeFilter(tt === 'all' ? '' : tt)}
                    >{tt === 'all' ? 'All Types' : tt}</button>
                  ))}
                </div>
              </div>

              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Date</th><th>Admin</th><th>Action</th><th>Target</th><th>IP Address</th><th>Details</th></tr></thead>
                    <tbody>
                      {auditLogs.map((log: any) => (
                        <tr key={log.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <small>{new Date(log.createdAt).toLocaleDateString()}</small><br />
                            <small style={{ color: '#94a3b8' }}>{new Date(log.createdAt).toLocaleTimeString()}</small>
                          </td>
                          <td>
                            <strong>{log.userName || 'System'}</strong>
                            {log.userEmail && <><br /><small style={{ color: '#64748b' }}>{log.userEmail}</small></>}
                          </td>
                          <td>
                            <span className="badge-tag" style={{
                              background: log.action === 'DELETE' ? '#fef2f2' : log.action === 'CREATE' ? '#f0fdf4' : log.action === 'UPDATE' ? '#eff6ff' : '#f8fafc',
                              color: log.action === 'DELETE' ? '#dc2626' : log.action === 'CREATE' ? '#16a34a' : log.action === 'UPDATE' ? '#2563eb' : '#64748b',
                            }}>{log.action}</span>
                          </td>
                          <td>
                            <span className="badge-tag">{log.targetType}</span>
                            {log.targetId && <><br /><small style={{ color: '#94a3b8' }}>#{String(log.targetId).slice(-8)}</small></>}
                          </td>
                          <td><small style={{ color: '#64748b' }}>{log.ipAddress || '-'}</small></td>
                          <td style={{ maxWidth: 250 }}>
                            <small style={{ color: '#64748b', wordBreak: 'break-word' }}>{log.details ? (typeof log.details === 'string' ? log.details : JSON.stringify(log.details).slice(0, 100)) : '-'}</small>
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No audit logs found.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <PaginationBar page={auditPage} total={auditTotal} perPage={50} onPageChange={setAuditPage} />
              </div>
            </section>
          )}

        </div>
      </main>

      {/* GALLERY SELECTION MODAL */}
      {isGalleryModalOpen && (
        <div className="modal-overlay" onClick={() => setIsGalleryModalOpen(false)}>
          <div className="modal-box wide" onClick={e => e.stopPropagation()} style={{ maxWidth: 900, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>Select Image</h2>
              <button className="btn-icon" onClick={() => setIsGalleryModalOpen(false)}><XIcon size={18} /></button>
            </div>
            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {gallery.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                  <ImageIcon size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                  <p>No images in gallery.</p>
                  <Link href="/admin/add-gallery" className="btn btn-primary" style={{ marginTop: '1rem', display: 'inline-flex' }} onClick={() => setIsGalleryModalOpen(false)}>Go to Gallery</Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
                  {gallery.map((img: any) => (
                    <div
                      key={img.id}
                      onClick={() => {
                        if (galleryModalMode === 'featured') {
                          setDestImage(img.url);
                        } else if (galleryModalMode === 'location') {
                          setLocImage(img.url);
                        }
                        setIsGalleryModalOpen(false);
                      }}
                      style={{
                        aspectRatio: '1', borderRadius: 12, overflow: 'hidden', cursor: 'pointer', position: 'relative',
                        border: '2px solid transparent', transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.border = '2px solid var(--primary)'}
                      onMouseLeave={e => e.currentTarget.style.border = '2px solid transparent'}
                    >
                      <img src={img.url} alt={img.title || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', color: 'white', padding: '4px 8px', fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {img.title || 'Image'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BOOKING DETAIL MODAL */}
      {bookingDetail && (
        <div className="modal-overlay" onClick={() => setBookingDetail(null)}>
          <div className="modal-box wide" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Booking Details</h2>
              <button className="btn-icon" onClick={() => setBookingDetail(null)}><XIcon size={18} /></button>
            </div>
            <div className="booking-detail-content">
              <div className="bd-row">
                <div className="bd-label">Order ID</div>
                <div className="bd-value"><strong>{bookingDetail.orderId || `#${String(bookingDetail.id).slice(-6)}`}</strong></div>
              </div>
              <div className="bd-row">
                <div className="bd-label">Customer</div>
                <div className="bd-value">{bookingDetail.user?.name || 'Guest'}<br /><small style={{ color: '#64748b' }}>{bookingDetail.user?.email}</small></div>
              </div>
              <div className="bd-row">
                <div className="bd-label">Total</div>
                <div className="bd-value"><strong style={{ color: 'var(--primary)', fontSize: '1.2rem' }}>{formatPrice(bookingDetail.totalPrice || 0)}</strong></div>
              </div>
              <div className="bd-row">
                <div className="bd-label">Status</div>
                <div className="bd-value">
                  <select className={`status-select-inline ${bookingDetail.status?.toLowerCase()}`} value={bookingDetail.status} onChange={e => { changeBookingStatus(bookingDetail.id, e.target.value); setBookingDetail({ ...bookingDetail, status: e.target.value }); }}>
                    <option value="Pending">Pending</option><option value="Confirmed">Confirmed</option><option value="Cancelled">Cancelled</option><option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div className="bd-row">
                <div className="bd-label">Payment</div>
                <div className="bd-value">
                  <span className={`payment-badge ${bookingDetail.paymentStatus === 'PAID' ? 'paid' : 'unpaid'}`}
                    onClick={async () => { const newPS = bookingDetail.paymentStatus === 'PAID' ? 'PENDING' : 'PAID'; try { await bookingsApi.updatePayment(bookingDetail.id, newPS); setBookingDetail({ ...bookingDetail, paymentStatus: newPS }); loadData(); } catch { toast('Failed to update payment', 'error'); } }}
                  >{bookingDetail.paymentStatus === 'PAID' ? 'PAID' : 'UNPAID'}</span>
                </div>
              </div>
              {bookingDetail.tour && (
                <>
                  <h3 style={{ marginTop: '1.5rem', fontSize: '1rem', fontWeight: 700, color: 'var(--secondary)' }}>Tour</h3>
                  <div className="bd-item-card">
                    <strong>{bookingDetail.tour.title}</strong>
                    <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.85rem', color: '#64748b' }}>
                      <span>📅 {bookingDetail.date ? new Date(bookingDetail.date).toLocaleDateString() : 'N/A'}</span>
                      <span>👥 {(bookingDetail.adultCount || 0)}A {(bookingDetail.childCount || 0)}C</span>
                      <span>💰 {formatPrice(bookingDetail.totalPrice || 0)}</span>
                    </div>
                  </div>
                </>
              )}
              <div style={{ marginTop: '1rem', fontSize: '0.8rem', color: '#94a3b8' }}>Created: {bookingDetail.createdAt ? new Date(bookingDetail.createdAt).toLocaleString() : 'N/A'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {replyModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <h3>Reply to Review</h3>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1rem' }}>Your response will be visible publicly on the tour page as "SeaLand Trip".</p>
            <textarea
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              rows={5}
              placeholder="Thank you for joining our tour! We are glad you enjoyed..."
              style={{ width: '100%', padding: '1rem', borderRadius: 12, border: '1px solid #e2e8f0', resize: 'vertical', fontFamily: 'inherit' }}
            />
            <div className="modal-actions" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => setReplyModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitReply}>Post Reply</button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {confirmModal.open && (
        <div className="modal-overlay" onClick={() => setConfirmModal(m => ({ ...m, open: false }))}>
          <div className="modal-box confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="confirm-icon">
              <Trash2 size={32} />
            </div>
            <h2>{confirmModal.title}</h2>
            <p>{confirmModal.message}</p>
            <div className="confirm-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmModal(m => ({ ...m, open: false }))}>Cancel</button>
              <button className="btn btn-danger" onClick={() => { confirmModal.onConfirm(); setConfirmModal(m => ({ ...m, open: false })); }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-wrapper { display: flex; min-height: 100vh; background: #f4f6fa; }
        .admin-sidebar { width: 260px; background: white; border-right: 1px solid #eef2f6; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
        .sidebar-header { padding: 1.5rem; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #f1f5f9; }
        .admin-badge { background: var(--primary); color: white; padding: 2px 10px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; }
        .sidebar-nav { padding: 1rem; display: flex; flex-direction: column; gap: 2px; flex: 1; }
        .nav-item { display: flex; align-items: center; gap: 10px; padding: 0.8rem 1rem; border: none; background: none; border-radius: 12px; font-size: 0.9rem; font-weight: 500; color: #64748b; cursor: pointer; text-decoration: none; transition: all 0.2s; width: 100%; text-align: left; box-sizing: border-box; }
        .nav-item:hover { background: #f8fafc; color: var(--primary); }
        .nav-item.active { background: rgba(89, 69, 174, 0.08); color: var(--primary); font-weight: 700; }
        .nav-item.logout { color: #64748b; margin-top: auto; }
        .nav-item.logout:hover { background: #fef2f2; color: #ef4444; }
        .nav-spacer { height: 1rem; }
        .nav-divider { height: 1px; background: #f1f5f9; margin: 0.5rem 0; }
        .admin-main { flex: 1; min-width: 0; }
        .admin-topbar { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: white; border-bottom: 1px solid #eef2f6; position: sticky; top: 0; z-index: 10; }
        .search-box { display: flex; align-items: center; gap: 10px; background: #f4f6fa; padding: 0.7rem 1.2rem; border-radius: 14px; width: 350px; }
        .search-box input { border: none; background: none; outline: none; font-size: 0.9rem; flex: 1; }
        .admin-profile { display: flex; align-items: center; gap: 12px; }
        .admin-info { display: flex; flex-direction: column; text-align: right; }
        .admin-info strong { font-size: 0.9rem; color: var(--secondary); }
        .admin-info span { font-size: 0.75rem; color: #94a3b8; }
        .admin-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), #7c3aed); color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; }
        .admin-content { padding: 2rem; }
        .screen-header { margin-bottom: 2rem; }
        .screen-header.row { display: flex; justify-content: space-between; align-items: center; }
        .screen-header h1 { font-size: 1.8rem; font-weight: 800; color: var(--secondary); }
        .screen-header p { color: #64748b; margin-top: 0.3rem; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; }
        .data-card { background: white; border-radius: 20px; padding: 1.5rem; border: 1px solid #eef2f6; }
        .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
        .card-header h2 { font-size: 1.1rem; font-weight: 700; color: var(--secondary); }
        .table-wrapper { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; padding: 0.8rem 1rem; font-size: 0.8rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; border-bottom: 2px solid #f1f5f9; }
        td { padding: 1rem; border-bottom: 1px solid #f8fafc; font-size: 0.9rem; color: var(--secondary); vertical-align: middle; }
        .status-badge { padding: 4px 12px; border-radius: 30px; font-size: 0.75rem; font-weight: 700; display: inline-block; }
        .status-badge.pending { background: #fef3c7; color: #92400e; }
        .status-badge.confirmed { background: #dcfce7; color: #166534; }
        .status-badge.cancelled, .status-badge.rejected { background: #fee2e2; color: #991b1b; }
        .badge-tag { background: #f1f5f9; color: #64748b; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; }
        .badge-tag.status-active { background: #dcfce7; color: #166534; }
        .badge-tag.status-draft { background: #fef3c7; color: #92400e; }
        .badge-tag.status-paused { background: #fee2e2; color: #991b1b; }
        .action-btns { display: flex; gap: 0.5rem; }
        .btn-icon { width: 34px; height: 34px; border-radius: 10px; border: 1px solid #eef2f6; background: white; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; transition: all 0.2s; text-decoration: none; }
        .btn-icon:hover { background: #f1f5f9; color: var(--primary); }
        .btn-icon.delete:hover { background: #fef2f2; color: #ef4444; }
        .btn-icon:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-text { background: none; border: none; color: var(--primary); font-weight: 600; cursor: pointer; font-size: 0.85rem; }
        .overview-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
        .mini-list { display: flex; flex-direction: column; }
        .mini-item { display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid #f8fafc; align-items: center; }
        .mini-item img { width: 45px; height: 45px; border-radius: 10px; object-fit: cover; }
        .mini-info h4 { font-size: 0.9rem; font-weight: 700; color: var(--secondary); }
        .mini-info span { font-size: 0.8rem; color: #94a3b8; }
        .feedback-list { display: flex; flex-direction: column; gap: 1rem; }
        .feedback-card { background: #f8fafc; padding: 1.2rem; border-radius: 18px; border: 1px solid #eef2f6; }
        .fb-header { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
        .fb-header strong { font-size: 0.9rem; }
        .stars { display: flex; gap: 2px; }
        .feedback-card p { font-size: 0.85rem; color: #64748b; font-style: italic; margin: 0; }
        .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem; }
        .gallery-card { position: relative; border-radius: 15px; overflow: hidden; aspect-ratio: 1; border: 1px solid #eee; }
        .gallery-card img { width: 100%; height: 100%; object-fit: cover; }
        .gallery-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
        .gallery-card:hover .gallery-overlay { opacity: 1; }
        .empty-gallery { grid-column: 1 / -1; text-align: center; padding: 4rem; color: #94a3b8; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
        .modal-box { background: white; padding: 2.5rem; border-radius: 30px; width: 480px; max-width: 90vw; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .modal-header h2 { margin: 0; font-size: 1.5rem; color: var(--secondary); }
        .form-group { margin-bottom: 1.5rem; }
        .form-group label { display: block; margin-bottom: 0.7rem; font-weight: 700; color: var(--secondary); font-size: 0.9rem; }
        .form-group input { width: 100%; padding: 1rem; border: 2px solid #f1f5f9; border-radius: 15px; font-weight: 500; outline: none; font-size: 0.95rem; }
        .form-group input:focus { border-color: var(--primary); }
        .post-tabs { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; }
        .tab-btn { padding: 0.6rem 1.2rem; border: 1px solid #eef2f6; background: white; border-radius: 10px; font-weight: 600; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
        .tab-btn.active { background: var(--primary); color: white; border-color: var(--primary); }
        .tab-btn .count { background: rgba(0,0,0,0.1); padding: 1px 8px; border-radius: 20px; font-size: 0.75rem; }
        .tab-btn.active .count { background: rgba(255,255,255,0.2); }
        .seo-badge { padding: 4px 10px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; }
        .seo-badge.good { background: #dcfce7; color: #166534; }
        .seo-badge.ok { background: #fef3c7; color: #92400e; }
        .seo-badge.needs_improvement { background: #fee2e2; color: #991b1b; }
        /* Filter bar */
        .filter-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem; padding: 1rem 1.5rem; background: white; border-radius: 16px; border: 1px solid #eef2f6; }
        .filter-group { display: flex; align-items: center; gap: 0.4rem; color: #94a3b8; }
        .filter-btn { padding: 0.45rem 0.9rem; border: 1px solid #eef2f6; background: white; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 0.8rem; transition: all 0.2s; display: flex; align-items: center; gap: 5px; }
        .filter-btn:hover { background: #f8fafc; }
        .filter-btn.active { background: var(--primary); color: white; border-color: var(--primary); }
        .filter-count { background: rgba(0,0,0,0.08); padding: 1px 6px; border-radius: 10px; font-size: 0.7rem; }
        .filter-btn.active .filter-count { background: rgba(255,255,255,0.25); }
        /* Status dropdown inline */
        .status-select-inline { padding: 4px 8px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; border: 1px solid transparent; cursor: pointer; outline: none; appearance: auto; }
        .status-select-inline.pending { background: #fef3c7; color: #92400e; border-color: #fde68a; }
        .status-select-inline.confirmed { background: #dcfce7; color: #166534; border-color: #bbf7d0; }
        .status-select-inline.cancelled, .status-select-inline.rejected { background: #fee2e2; color: #991b1b; border-color: #fecaca; }
        /* Payment badge */
        .payment-badge { font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 6px; cursor: pointer; transition: all 0.2s; display: inline-block; }
        .payment-badge.paid { background: #dcfce7; color: #166534; }
        .payment-badge.unpaid { background: #fee2e2; color: #991b1b; }
        .payment-badge:hover { opacity: 0.8; }
        /* Clickable rows + hover + zebra */
        .clickable-row { transition: background 0.15s; }
        .clickable-row:hover { background: #f8fafc; }
        tbody tr:nth-child(even) { background: #fafbfc; }
        tbody tr:nth-child(even):hover { background: #f1f5f9; }
        /* Empty state */
        .empty-state { text-align: center; padding: 4rem 2rem !important; color: #94a3b8; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        /* Booking detail modal */
        .modal-box.wide { width: 560px; }
        .booking-detail-content { padding: 0 2.5rem 2rem; }
        .bd-row { display: flex; justify-content: space-between; align-items: center; padding: 0.8rem 0; border-bottom: 1px solid #f1f5f9; }
        .bd-label { font-weight: 700; font-size: 0.85rem; color: #94a3b8; min-width: 100px; }
        .bd-value { font-weight: 600; color: var(--secondary); text-align: right; }
        .bd-item-card { background: #f8fafc; padding: 1rem; border-radius: 12px; border: 1px solid #eef2f6; margin-top: 0.75rem; }
        /* Confirm modal */
        .confirm-modal { text-align: center; padding: 2.5rem !important; max-width: 420px; }
        .confirm-icon { width: 64px; height: 64px; border-radius: 50%; background: #fee2e2; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem; color: #ef4444; }
        .confirm-modal h2 { font-size: 1.3rem; margin-bottom: 0.5rem; }
        .confirm-modal p { color: #64748b; font-size: 0.9rem; margin-bottom: 1.5rem; line-height: 1.5; }
        .confirm-actions { display: flex; gap: 0.75rem; justify-content: center; }
        .btn-danger { background: #ef4444; color: white; border: none; }
        .btn-danger:hover { background: #dc2626; }
        /* Active sidebar enhancement */
        .nav-item.active { background: rgba(89, 69, 174, 0.12); color: var(--primary); font-weight: 700; box-shadow: inset 3px 0 0 var(--primary); }
        /* Notification badge */
        .nav-badge { background: #ef4444; color: white; font-size: 0.65rem; font-weight: 800; padding: 2px 7px; border-radius: 10px; margin-left: auto; min-width: 18px; text-align: center; }
        /* Bulk action bar */
        .bulk-bar { display: flex; justify-content: space-between; align-items: center; background: var(--primary); color: white; padding: 0.8rem 1.5rem; border-radius: 14px; margin-bottom: 1rem; font-size: 0.9rem; font-weight: 600; }
        .btn-sm { padding: 0.4rem 0.9rem; border: none; border-radius: 8px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: opacity 0.2s; }
        .btn-sm:hover { opacity: 0.85; }
        @media (max-width: 768px) {
          .admin-wrapper { flex-direction: column; }
          .admin-sidebar { width: 100%; height: auto; position: static; flex-direction: row; overflow-x: auto; }
          .sidebar-nav { flex-direction: row; }
          .overview-grid { grid-template-columns: 1fr; }
          .filter-bar { flex-direction: column; }
        }
      `}</style>
    </div>
  );

  // Helper functions
  function openDestModal(editId?: string) {
    if (editId) {
      const dest = destinations.find((d: any) => d.id === editId);
      if (dest) {
        setDestEditId(dest.id);
        setDestName(dest.name);
        setDestImage(dest.image);
      }
    } else {
      setDestEditId(null);
      setDestName('');
      setDestImage('');
    }
    setDestModalOpen(true);
  }

  async function saveDest() {
    try {
      if (destEditId) {
        await destinationsApi.update(destEditId, { name: destName, image: destImage });
      } else {
        await destinationsApi.create({ name: destName, image: destImage });
      }
      setDestModalOpen(false);
      loadData();
    } catch { toast('Failed to save destination', 'error'); }
  }
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    purple: 'rgba(89, 69, 174, 0.1)',
    blue: 'rgba(59, 130, 246, 0.1)',
    orange: 'rgba(249, 115, 22, 0.1)',
    green: 'rgba(34, 197, 94, 0.1)',
  };
  return (
    <div style={{
      background: 'white', borderRadius: 20, padding: '1.5rem',
      border: '1px solid #eef2f6', display: 'flex', alignItems: 'center', gap: '1rem',
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 14,
        background: colors[color] || colors.purple,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: color === 'blue' ? '#ef4444' : color === 'orange' ? '#f97316' : color === 'green' ? '#22c55e' : 'var(--primary)',
      }}>{icon}</div>
      <div>
        <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>{label}</span>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--secondary)', margin: 0 }}>{value}</h3>
      </div>
    </div>
  );
}

// Utility functions
async function cloneTour(id: string) {
  try {
    const original = await toursApi.get(id);
    const tour = original.tour || original;
    const { id: _id, createdAt: _c, updatedAt: _u, slug: _s, ...rest } = tour;
    await toursApi.create({ ...rest, title: tour.title + ' (Copy)' });
  } catch {
    toast('Failed to clone tour', 'error');
  }
}

async function duplicatePost(slug: string) {
  try {
    const original = await postsApi.get(slug);
    const post = original.post || original;
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = post;
    await postsApi.create({ ...rest, title: post.title + ' (Copy)', slug: post.slug + '-copy' });
  } catch {
    toast('Failed to duplicate post', 'error');
  }
}

async function trashPost(slug: string) {
  if (confirm('Move this post to trash?')) {
    try {
      await postsApi.delete(slug);
    } catch {
      toast('Failed to trash post', 'error');
    }
  }
}
