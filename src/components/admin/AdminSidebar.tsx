'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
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
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  hasAdminCapability,
  type AdminCapability,
} from '@/features/admin/shared/utils/permissions';

interface AdminSidebarProps {
  unreadMessageCount: number;
  adminRole?: string | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badgeKey?: string;
  capability: AdminCapability;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        href: '/admin',
        label: 'Dashboard',
        icon: LayoutDashboard,
        exact: true,
        capability: 'dashboard:view',
      },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/homepage', label: 'Homepage', icon: Home, capability: 'homepage:manage' },
      { href: '/admin/tours', label: 'Tours', icon: Map, capability: 'tours:read' },
      { href: '/admin/categories', label: 'Categories', icon: Tag, capability: 'taxonomy:manage' },
      {
        href: '/admin/destinations',
        label: 'Destinations',
        icon: Globe,
        capability: 'taxonomy:manage',
      },
      {
        href: '/admin/locations',
        label: 'Locations',
        icon: MapPin,
        capability: 'taxonomy:manage',
      },
      {
        href: '/admin/gallery',
        label: 'Gallery',
        icon: ImageIcon,
        capability: 'gallery:manage',
      },
      { href: '/admin/posts', label: 'Blog', icon: FileText, capability: 'posts:manage' },
    ],
  },
  {
    label: 'Operations',
    items: [
      {
        href: '/admin/bookings',
        label: 'Bookings',
        icon: CalendarCheck,
        badgeKey: 'bookings',
        capability: 'bookings:read',
      },
      {
        href: '/admin/reviews',
        label: 'Reviews',
        icon: MessageSquare,
        capability: 'reviews:moderate',
      },
      {
        href: '/admin/messages',
        label: 'Messages',
        icon: Inbox,
        badgeKey: 'messages',
        capability: 'messages:manage',
      },
      {
        href: '/admin/newsletter',
        label: 'Subscribers',
        icon: Mail,
        capability: 'newsletter:read',
      },
      { href: '/admin/users', label: 'Users', icon: Users, capability: 'users:manage' },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings, capability: 'settings:manage' },
      { href: '/admin/audit', label: 'Audit Logs', icon: Shield, capability: 'audit:read' },
    ],
  },
];

export default function AdminSidebar({ unreadMessageCount, adminRole }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const effectiveRole = user?.role ?? adminRole;

  const pendingBookingsQuery = useQuery({
    queryKey: adminQueryKeys.bookings.badge('PENDING'),
    queryFn: () => adminApi.bookings({ status: 'PENDING', limit: '1' }),
    staleTime: 60_000,
  });

  const pendingBookingCount = pendingBookingsQuery.data?.pagination?.total ?? 0;
  const visibleNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasAdminCapability(effectiveRole, item.capability)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Sidebar variant="floating" collapsible="icon">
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
        {visibleNavGroups.map((group) => (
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
