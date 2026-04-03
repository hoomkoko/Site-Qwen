'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Home,
  Map,
  Tag,
  Globe,
  MapPin,
  ImageIcon,
  FileText,
  CalendarCheck,
  MessageSquare,
  Inbox,
  Mail,
  Users,
  Settings,
  Shield,
  ExternalLink,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

interface AdminSidebarProps {
  unreadMessageCount: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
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
    items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true }],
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
      .then((r) => r.json())
      .then((d) => setPendingBookingCount(d.pagination?.total ?? 0))
      .catch(() => {});
  }, []);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="hover:bg-transparent active:bg-transparent"
              asChild
            >
              <Link href="/admin">
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={120}
                  height={40}
                  className="object-contain group-data-[collapsible=icon]:hidden"
                />
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={28}
                  height={28}
                  className="hidden object-contain group-data-[collapsible=icon]:block"
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                        <Link href={item.href}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.badgeKey === 'bookings' && pendingBookingCount > 0 && (
                        <SidebarMenuBadge>{pendingBookingCount}</SidebarMenuBadge>
                      )}
                      {item.badgeKey === 'messages' && unreadMessageCount > 0 && (
                        <SidebarMenuBadge className="bg-destructive text-destructive-foreground size-2 rounded-full p-0" />
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <Separator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Back to Site">
              <Link href="/">
                <ExternalLink />
                <span>Back to Site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
