'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home } from 'lucide-react';

interface Screen {
  id: string;
  label: string;
  icon: React.ComponentType<{ size: number }>;
}

interface AdminSidebarProps {
  screens: Screen[];
  activeScreen: string;
  pendingBookingCount: number;
  onSwitchScreen: (id: string) => void;
}

export default function AdminSidebar({ screens, activeScreen, pendingBookingCount, onSwitchScreen }: AdminSidebarProps) {
  const router = useRouter();

  return (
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
                  onSwitchScreen(s.id);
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
  );
}
