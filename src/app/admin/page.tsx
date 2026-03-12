'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { State } from '@/lib/state';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { toast } from '@/components/Toast';
import {
  LayoutDashboard, Map, CalendarCheck, Users, MessageSquare,
  Mail, Globe, ImageIcon, FileText, Home, Search, Plus,
  Edit3, Trash2, Copy, Eye, Star, MapPin, ChevronLeft, ChevronRight,
  DollarSign, TrendingUp, UserPlus, FileCheck, Upload, X as XIcon,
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
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'posts', label: 'Content', icon: FileText, spacer: true },
];

export default function AdminPage() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const { formatPrice } = useCurrency();

  const [activeScreen, setActiveScreen] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [, setRefresh] = useState(0);

  // Destination modal
  const [destModalOpen, setDestModalOpen] = useState(false);
  const [destEditId, setDestEditId] = useState<number | null>(null);
  const [destName, setDestName] = useState('');
  const [destImage, setDestImage] = useState('');

  // Posts state
  const [postStatusFilter, setPostStatusFilter] = useState('all');
  const [postPage, setPostPage] = useState(0);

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

  const forceRefresh = () => setRefresh(r => r + 1);

  useEffect(() => {
    if (user && !isAdmin) router.push('/');
  }, [user, isAdmin, router]);

  if (!user || !isAdmin) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ width: 48, height: 48, border: '3px solid #fee2e2', borderTopColor: '#c0392b', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#666' }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Data
  const tours = State.getTours();
  const allBookings = State.getAllBookings();
  const users = State.getUsers();
  const reviews = State.getAllReviews();
  const posts = State.getPosts();
  const destinations = State.getDestinations();
  const gallery = State.getGallery();
  const subscribers = State.getNewsletterSubscribers();
  const totalRevenue = allBookings.reduce((s: number, b: any) => s + (b.total || 0), 0);

  // Search filter helper
  const matchesSearch = (text: string) => !searchQuery || text.toLowerCase().includes(searchQuery.toLowerCase());

  return (
    <div className="admin-wrapper">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <Image src="/images/SealandLogo.png" alt="SeaLand" width={120} height={40} style={{ objectFit: 'contain' }} />
          <span className="admin-badge">ADMIN</span>
        </div>
        <nav className="sidebar-nav">
          {screens.map((s) => (
            <div key={s.id}>
              {s.spacer && <div className="nav-spacer" />}
              <button
                className={`nav-item ${activeScreen === s.id ? 'active' : ''}`}
                onClick={() => switchScreen(s.id)}
              >
                <s.icon size={18} />
                <span>{s.label}</span>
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
              <div className="screen-header">
                <h1>Executive Overview</h1>
                <p>Welcome back, here&apos;s what&apos;s happening with SeaLand today.</p>
              </div>
              <div className="stats-grid">
                <StatCard icon={<DollarSign />} label="Total Revenue" value={formatPrice(totalRevenue)} color="purple" />
                <StatCard icon={<TrendingUp />} label="Total Bookings" value={String(allBookings.length)} color="blue" />
                <StatCard icon={<MessageSquare />} label="Reviews" value={String(reviews.length)} color="orange" />
                <StatCard icon={<UserPlus />} label="Users" value={String(users.length)} color="green" />
                <StatCard icon={<FileCheck />} label="Published" value={String(posts.filter((p: any) => p.status === 'published').length)} color="purple" />
              </div>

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
                        const item = b.items?.[0];
                        return (
                          <tr key={b.id}>
                            <td><strong>{b.orderId || `#${String(b.id).slice(-6)}`}</strong><br /><small>{b.customer?.name || b.customer}</small></td>
                            <td>{item?.title || b.title || 'Unknown'}</td>
                            <td>{item?.date || b.date || 'N/A'}</td>
                            <td>{formatPrice(b.total)}</td>
                            <td>
                              <span className={`status-badge ${b.status?.toLowerCase()}`}
                                onClick={() => { cycleBookingStatus(b.id); forceRefresh(); }}
                                style={{ cursor: 'pointer' }}
                              >{b.status}</span>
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
                    {[...tours].sort((a: any, b: any) => (b.reviews || 0) - (a.reviews || 0)).slice(0, 4).map((t: any) => (
                      <div key={t.id} className="mini-item">
                        <img src={t.image} alt="" />
                        <div className="mini-info">
                          <h4>{t.title}</h4>
                          <span>{t.reviews} Reviews &bull; {t.rating} ★</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="data-card">
                  <div className="card-header"><h2>Latest Feedback</h2></div>
                  <div className="feedback-list">
                    {reviews.sort((a: any, b: any) => b.id - a.id).slice(0, 3).map((r: any) => (
                      <div key={r.id} className="feedback-card">
                        <div className="fb-header">
                          <strong>{r.userName}</strong>
                          <div className="stars">{Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} size={12} fill={i < r.rating ? '#ffb800' : 'none'} color={i < r.rating ? '#ffb800' : '#cbd5e1'} />
                          ))}</div>
                        </div>
                        <p>&ldquo;{r.body?.length > 80 ? r.body.substring(0, 80) + '...' : r.body}&rdquo;</p>
                      </div>
                    ))}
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
                    <thead><tr><th>Tour</th><th>Category</th><th>Location</th><th>Price</th><th>Rating</th><th>Actions</th></tr></thead>
                    <tbody>
                      {tours.filter((t: any) => matchesSearch(t.title + t.category + t.location)).map((t: any) => (
                        <tr key={t.id}>
                          <td>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, marginBottom: 4 }}>ID: {t.refCode || t.id}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <img src={t.image} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                              <strong>{t.title}</strong>
                            </div>
                          </td>
                          <td><span className="badge-tag">{t.category}</span></td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748b' }}><MapPin size={14} />{t.location || 'Istanbul'}</span></td>
                          <td style={{ fontWeight: 700 }}>{formatPrice(t.price)}</td>
                          <td><span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#ffb800' }}><Star size={14} fill="#ffb800" />{t.rating}</span></td>
                          <td>
                            <div className="action-btns">
                              <Link href={`/admin/add-tour?id=${t.id}`} className="btn-icon" title="Edit"><Edit3 size={16} /></Link>
                              <button className="btn-icon" title="Clone" onClick={() => { cloneTour(t.id); forceRefresh(); }}><Copy size={16} /></button>
                              <button className="btn-icon delete" title="Delete" onClick={() => { deleteTour(t.id); forceRefresh(); }}><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {tours.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No products found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* BOOKINGS */}
          {activeScreen === 'bookings' && (
            <section>
              <div className="screen-header"><h1>All Bookings</h1><p>Track every reservation and customer engagement.</p></div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Order</th><th>Customer</th><th>Tour</th><th>Date</th><th>People</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
                    <tbody>
                      {allBookings.filter((b: any) => matchesSearch((b.orderId || '') + (b.customer?.name || b.customer || '') + (b.items?.[0]?.title || ''))).map((b: any) => {
                        const item = b.items?.[0];
                        const guests = b.items ? b.items.reduce((s: number, it: any) => s + (it.adults || 0) + (it.children || 0) + (it.infants || 0), 0) : (b.adults || 0) + (b.children || 0) + (b.infants || 0);
                        const paid = b.paymentStatus === 'payment_paid';
                        return (
                          <tr key={b.id}>
                            <td style={{ fontWeight: 'bold' }}>{b.orderId || `#${String(b.id).slice(-6)}`}</td>
                            <td><strong>{b.customer?.name || b.customer}</strong><br /><small style={{ color: '#666' }}>{b.email || b.customer?.email}</small></td>
                            <td><strong>{item?.title || b.title || 'Unknown'}</strong>{b.items?.length > 1 && <small style={{ color: 'var(--primary)' }}> +{b.items.length - 1} more</small>}</td>
                            <td>{item?.date || b.date || 'N/A'}</td>
                            <td>{guests}</td>
                            <td><strong style={{ color: 'var(--secondary)' }}>{formatPrice(b.total)}</strong></td>
                            <td>
                              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: paid ? '#166534' : '#991b1b', background: paid ? '#dcfce7' : '#fee2e2', padding: '4px 8px', borderRadius: 4, cursor: 'pointer' }}
                                onClick={() => { togglePaymentStatus(b.id); forceRefresh(); }}
                              >{paid ? 'PAID' : 'UNPAID'}</span>
                            </td>
                            <td>
                              <span className={`status-badge ${b.status?.toLowerCase()}`} style={{ cursor: 'pointer' }}
                                onClick={() => { cycleBookingStatus(b.id); forceRefresh(); }}
                              >{b.status}</span>
                            </td>
                          </tr>
                        );
                      })}
                      {allBookings.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem' }}>No bookings yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* USERS */}
          {activeScreen === 'users' && (
            <section>
              <div className="screen-header"><h1>User Management</h1><p>Monitor registered accounts.</p></div>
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
                            <td><span className="badge-tag" style={{ background: role === 'Admin' ? '#f0fdf4' : '#f8fafc', color: role === 'Admin' ? '#166534' : '#64748b' }}>{role.toUpperCase()}</span></td>
                            <td>
                              <select
                                defaultValue={role}
                                onChange={(e) => { State.updateUserRole(u.id, e.target.value); forceRefresh(); }}
                                style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.8rem' }}
                              >
                                <option value="User">User</option>
                                <option value="Author">Author</option>
                                <option value="Admin">Admin</option>
                              </select>
                            </td>
                            <td>{u.id ? new Date(u.id).toLocaleDateString() : '2024'}</td>
                            <td>{(u.bookings || []).length} Bookings</td>
                            <td><span className="status-badge confirmed">Active</span></td>
                          </tr>
                        );
                      })}
                      {users.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center' }}>No users yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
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
                      {reviews.filter((r: any) => matchesSearch(r.userName + r.body)).map((r: any) => {
                        const tour = tours.find((t: any) => t.id == r.tourId);
                        return (
                          <tr key={r.id}>
                            <td><strong>{tour ? tour.title : 'Deleted Tour'}</strong></td>
                            <td><strong>{r.userName}</strong></td>
                            <td style={{ color: '#ffb800', fontWeight: 'bold' }}>{r.rating} ★</td>
                            <td><div style={{ maxWidth: 300, fontSize: '0.9rem', color: '#64748b' }}>{r.body}</div></td>
                            <td><small>{r.date}</small></td>
                            <td><button className="btn-icon delete" onClick={() => { State.deleteReview(r.id); forceRefresh(); }}><Trash2 size={16} /></button></td>
                          </tr>
                        );
                      })}
                      {reviews.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No reviews yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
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
                  <Copy size={16} /> Copy All Emails
                </button>
              </div>
              <div className="data-card">
                <div className="table-wrapper">
                  <table>
                    <thead><tr><th>Email</th><th>Date</th><th>Actions</th></tr></thead>
                    <tbody>
                      {subscribers.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((sub: any) => (
                        <tr key={sub.email}>
                          <td><strong>{sub.email}</strong></td>
                          <td>{new Date(sub.date).toLocaleDateString()}</td>
                          <td>
                            <button className="btn-icon" onClick={() => { navigator.clipboard.writeText(sub.email); }} title="Copy"><Copy size={14} /></button>
                            <button className="btn-icon delete" onClick={() => { if (confirm(`Remove ${sub.email}?`)) { State.removeSubscriber(sub.email); forceRefresh(); } }} title="Delete"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))}
                      {subscribers.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '3rem' }}>No subscribers yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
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
                        const count = tours.filter((t: any) => (t.location || '').toLowerCase().includes(d.name.toLowerCase())).length;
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
                                <button className="btn-icon delete" onClick={() => { if (confirm('Delete destination?')) { State.deleteDestination(d.id); forceRefresh(); } }}><Trash2 size={16} /></button>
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
                          await State.addToGallery(ev.target?.result as string);
                          forceRefresh();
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
                            await State.deleteFromGallery(item.id);
                            forceRefresh();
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
                <div><h1>Content Management</h1><p>Manage posts, pages, and SEO.</p></div>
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
                                <Link href={`/admin/add-post?id=${post.id}`} className="btn-icon" title="Edit"><Edit3 size={16} /></Link>
                                <button className="btn-icon" title="Duplicate" onClick={() => { duplicatePost(post.id); forceRefresh(); }}><Copy size={16} /></button>
                                <button className="btn-icon delete" title="Trash" onClick={() => { trashPost(post.id); forceRefresh(); }}><Trash2 size={16} /></button>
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
        </div>
      </main>

      <style jsx>{`
        .admin-wrapper { display: flex; min-height: 100vh; background: #f4f6fa; }
        .admin-sidebar { width: 260px; background: white; border-right: 1px solid #eef2f6; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
        .sidebar-header { padding: 1.5rem; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #f1f5f9; }
        .admin-badge { background: var(--primary); color: white; padding: 2px 10px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; }
        .sidebar-nav { padding: 1rem; display: flex; flex-direction: column; gap: 2px; flex: 1; }
        .nav-item { display: flex; align-items: center; gap: 10px; padding: 0.8rem 1rem; border: none; background: none; border-radius: 12px; font-size: 0.9rem; font-weight: 500; color: #64748b; cursor: pointer; text-decoration: none; transition: all 0.2s; width: 100%; text-align: left; }
        .nav-item:hover { background: #f8fafc; color: var(--primary); }
        .nav-item.active { background: rgba(89, 69, 174, 0.08); color: var(--primary); font-weight: 700; }
        .nav-item.logout { color: #64748b; }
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
        .badge-tag { background: #f1f5f9; color: #64748b; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; }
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
        @media (max-width: 768px) {
          .admin-wrapper { flex-direction: column; }
          .admin-sidebar { width: 100%; height: auto; position: static; flex-direction: row; overflow-x: auto; }
          .sidebar-nav { flex-direction: row; }
          .overview-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );

  // Helper functions
  function openDestModal(editId?: number) {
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

  function saveDest() {
    const dests = State.getDestinations();
    if (destEditId) {
      const idx = dests.findIndex((d: any) => d.id === destEditId);
      if (idx > -1) dests[idx] = { ...dests[idx], name: destName, image: destImage };
    } else {
      dests.push({ id: Date.now(), name: destName, image: destImage });
    }
    State.saveDestinations(dests);
    setDestModalOpen(false);
    forceRefresh();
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
function cycleBookingStatus(id: number) {
  const statuses = ['Pending', 'Confirmed', 'Cancelled', 'Rejected'];
  const bookings = State.getAllBookings();
  const booking = bookings.find((b: any) => b.id == id);
  if (!booking) return;
  const idx = statuses.findIndex(s => s.toLowerCase() === booking.status.toLowerCase());
  const next = statuses[(idx + 1) % statuses.length];
  State.updateBookingStatus(id, next);
}

function togglePaymentStatus(id: number) {
  const bookings = State.getAllBookings();
  const booking = bookings.find((b: any) => b.id == id);
  if (!booking) return;
  const newStatus = booking.paymentStatus === 'payment_paid' ? 'payment_pending' : 'payment_paid';
  State.updateBookingPaymentStatus(id, newStatus);
}

function cloneTour(id: string | number) {
  const tours = State.getTours();
  const tour = tours.find((t: any) => t.id == id);
  if (tour) {
    const cloned = { ...tour, id: Date.now(), title: tour.title + ' (Copy)' };
    State.addTour(cloned);
  }
}

function deleteTour(id: string | number) {
  if (confirm('Delete this tour?')) {
    State.deleteTour(id);
  }
}

function duplicatePost(id: string) {
  const posts = State.getPosts();
  const post = posts.find((p: any) => p.id === id);
  if (post) {
    const newPost = { ...post, title: post.title + ' (Copy)', slug: post.slug + '-copy', id: 'p' + Date.now() };
    State.savePost(newPost);
  }
}

function trashPost(id: string) {
  if (confirm('Move this post to trash?')) {
    State.bulkUpdatePosts([id], 'trash');
  }
}
