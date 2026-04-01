'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Home, Map, Tag, Globe, MapPin, ImageIcon, FileText,
  CalendarCheck, MessageSquare, Inbox, Mail, Users, Settings, Shield,
} from 'lucide-react';

interface AdminSidebarProps {
  unreadMessageCount: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size: number }>;
  exact?: boolean;
  badgeKey?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/homepage', label: 'Homepage', icon: Home },
      { href: '/admin/tours', label: 'Tours', icon: Map },
      { href: '/admin/categories', label: 'Categories', icon: Tag },
      { href: '/admin/destinations', label: 'Destinations', icon: Globe },
      { href: '/admin/locations', label: 'Locations', icon: MapPin },
      { href: '/admin/gallery', label: 'Gallery', icon: ImageIcon },
      { href: '/admin/posts', label: 'Blog', icon: FileText },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/bookings', label: 'Bookings', icon: CalendarCheck, badgeKey: 'bookings' },
      { href: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
      { href: '/admin/messages', label: 'Messages', icon: Inbox, badgeKey: 'messages' },
      { href: '/admin/newsletter', label: 'Subscribers', icon: Mail },
      { href: '/admin/users', label: 'Users', icon: Users },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings },
      { href: '/admin/audit', label: 'Audit Logs', icon: Shield },
    ],
  },
];

export default function AdminSidebar({ unreadMessageCount }: AdminSidebarProps) {
  const pathname = usePathname();
  const [pendingBookingCount, setPendingBookingCount] = useState(0);

  useEffect(() => {
    fetch('/api/admin/bookings?status=Pending&limit=1', { credentials: 'include' })
      .then(r => r.json())
      .then(d => setPendingBookingCount(d.pagination?.total ?? 0))
      .catch(() => {});
  }, []);

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-header">
        <Image src="/logolar/SealandLogo.png" alt="SeaLand" width={120} height={40} style={{ objectFit: 'contain' }} />
      </div>
      <nav className="sidebar-nav">
        {navGroups.map((group) => (
          <div key={group.label} className="nav-group">
            <span className="nav-group-label">{group.label}</span>
            {group.items.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  style={{ textDecoration: 'none' }}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                  {item.badgeKey === 'bookings' && pendingBookingCount > 0 && (
                    <span className="nav-badge-count">{pendingBookingCount}</span>
                  )}
                  {item.badgeKey === 'messages' && unreadMessageCount > 0 && (
                    <span className="nav-badge" />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="nav-divider" />
        <Link href="/" className="nav-item logout">
          <Home size={18} />
          <span>Back to Site</span>
        </Link>
      </nav>
    </aside>
  );
}
