'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { State } from '@/lib/state';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import { validatePassword } from '@/lib/security';
import Link from 'next/link';
import {
  User,
  Calendar,
  Shield,
  Heart,
  LogOut,
  XCircle,
  Eye,
} from 'lucide-react';

interface Booking {
  id: number;
  orderId: string;
  items: { title: string; date: string; adults: number; children: number; infants: number; total: number }[];
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  date_created: string;
}

export default function ProfilePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, logout, updateUser, changePassword } = useAuth();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const [activeTab, setActiveTab] = useState('info');
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Profile form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Password form
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  // Expandable booking
  const [expandedBooking, setExpandedBooking] = useState<number | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }
    const tab = searchParams.get('tab');
    if (tab && ['info', 'bookings', 'security'].includes(tab)) {
      setActiveTab(tab);
    }
    setName(user.name || '');
    setEmail(user.email || '');
    setBookings(State.getBookings());
  }, [user, searchParams, router]);

  if (!user) return null;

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
      toast('Password must be at least 8 characters with uppercase, lowercase, and a number.', 'error');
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

  const handleCancelBooking = (id: number) => {
    if (confirm(t('cancel_booking_confirm') || 'Are you sure you want to cancel this booking?')) {
      State.cancelBooking(id);
      setBookings(State.getBookings());
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed': return '#166534';
      case 'pending': return '#92400e';
      case 'cancelled': return '#991b1b';
      default: return '#64748b';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status.toLowerCase()) {
      case 'confirmed': return '#dcfce7';
      case 'pending': return '#fef3c7';
      case 'cancelled': return '#fee2e2';
      default: return '#f1f5f9';
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Sidebar */}
        <aside className="profile-sidebar">
          <div className="profile-avatar">
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <h3 className="profile-name">{user.name}</h3>
          <p className="profile-email">{user.email}</p>

          <nav className="profile-nav">
            <button
              className={`profile-nav-btn ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              <User size={18} /> {t('personal_info') || 'Personal Info'}
            </button>
            <button
              className={`profile-nav-btn ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('bookings')}
            >
              <Calendar size={18} /> {t('my_bookings') || 'My Bookings'}
            </button>
            <button
              className={`profile-nav-btn ${activeTab === 'security' ? 'active' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <Shield size={18} /> {t('security') || 'Security'}
            </button>
            <Link href="/wishlist" className="profile-nav-btn">
              <Heart size={18} /> {t('wishlist') || 'Wishlist'}
            </Link>
            <button className="profile-nav-btn logout" onClick={handleLogout}>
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
                <button type="submit" className="btn btn-primary">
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
                  <Link href="/tours" className="btn btn-primary">
                    {t('explore_tours') || 'Explore Tours'}
                  </Link>
                </div>
              ) : (
                <div className="bookings-list">
                  {bookings.map((booking) => (
                    <div key={booking.id} className="booking-item">
                      <div className="booking-header">
                        <div className="booking-id">
                          <strong>{booking.orderId}</strong>
                          <span className="booking-date">
                            {booking.date_created ? new Date(booking.date_created).toLocaleDateString() : ''}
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
                          <strong className="booking-total">{formatPrice(booking.total)}</strong>
                        </div>
                      </div>

                      {booking.items && booking.items.length > 0 && (
                        <div className="booking-items-preview">
                          <span>{booking.items[0].title}</span>
                          {booking.items.length > 1 && (
                            <span className="more-items">+{booking.items.length - 1} more</span>
                          )}
                        </div>
                      )}

                      <div className="booking-actions">
                        <button
                          className="btn-text"
                          onClick={() => setExpandedBooking(expandedBooking === booking.id ? null : booking.id)}
                        >
                          <Eye size={14} /> {expandedBooking === booking.id ? 'Hide Details' : 'View Details'}
                        </button>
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
                          {booking.items?.map((item, i) => (
                            <div key={i} className="detail-item">
                              <strong>{item.title}</strong>
                              <span>{item.date} &bull; {item.adults}A {item.children}C {item.infants}I</span>
                              <span>{formatPrice(item.total)}</span>
                            </div>
                          ))}
                          <div className="detail-item" style={{ fontWeight: 700 }}>
                            <span>Payment: {(booking.paymentMethod || 'N/A').replace('_', ' ')}</span>
                            <span>{booking.paymentStatus === 'payment_paid' ? 'PAID' : 'UNPAID'}</span>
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
                  <label>{t('confirm_password') || 'Confirm New Password'}</label>
                  <input
                    type="password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  {t('update_password') || 'Update Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .profile-page {
          max-width: 1200px;
          margin: 0 auto;
          padding: 3rem 2rem 6rem;
        }
        .profile-container {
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
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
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
        .profile-nav-btn:hover { background: #f8fafc; color: var(--primary); }
        .profile-nav-btn.active {
          background: rgba(89, 69, 174, 0.08);
          color: var(--primary);
        }
        .profile-nav-btn.logout { color: #ef4444; margin-top: 1rem; }
        .profile-nav-btn.logout:hover { background: #fef2f2; }
        .content-card {
          background: white;
          border-radius: 24px;
          padding: 2.5rem;
          border: 1px solid #eef2f6;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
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
        .form-group input:focus { border-color: var(--primary); }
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
          box-shadow: 0 4px 16px rgba(0,0,0,0.04);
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
        .btn-text.danger { color: #ef4444; }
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
        @media (max-width: 768px) {
          .profile-container { grid-template-columns: 1fr; }
          .profile-sidebar { position: static; }
        }
      `}</style>
    </div>
  );
}
