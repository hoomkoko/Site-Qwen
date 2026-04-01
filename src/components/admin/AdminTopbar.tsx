'use client';

import Link from 'next/link';
import { Search, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AdminTopbar() {
  const { user } = useAuth();

  return (
    <header className="admin-topbar">
      <div className="search-box">
        <Search size={16} />
        <input
          type="text"
          placeholder="Search bookings, tours, users..."
        />
      </div>
      <div className="topbar-right">
        <Link href="/admin/add-tour" className="topbar-quick-btn">
          <Plus size={15} />
          New Tour
        </Link>
        <div className="admin-profile">
          <div className="admin-info">
            <strong>{user?.name}</strong>
            <span>Super Admin</span>
          </div>
          <div className="admin-avatar">{user?.name?.charAt(0).toUpperCase()}</div>
        </div>
      </div>
    </header>
  );
}
