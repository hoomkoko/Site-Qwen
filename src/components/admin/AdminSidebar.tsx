'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Home,
  Map,
  PlusCircle,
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
  Cog,
  LockKeyhole,
  SlidersHorizontal,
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
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  hasAdminCapability,
  type AdminCapability,
} from '@/features/admin/shared/utils/permissions';
import { cn } from '@/lib/utils';
import AdminSystemStatusFooter from '@/components/admin/AdminSystemStatusFooter';

interface AdminSidebarProps {
  unreadMessageCount: number;
  adminRole?: string | null;
  isMobile?: boolean;
  className?: string;
  pendingBookingCount?: number;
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
        href: adminRoutes.dashboard(),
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
      {
        href: adminRoutes.homepage(),
        label: 'Homepage',
        icon: Home,
        capability: 'homepage:manage',
      },
      { href: adminRoutes.tours(), label: 'Tours', icon: Map, capability: 'tours:read' },
      {
        href: adminRoutes.categories(),
        label: 'Categories',
        icon: Tag,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.destinations(),
        label: 'Destinations',
        icon: Globe,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.locations(),
        label: 'Locations',
        icon: MapPin,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.gallery(),
        label: 'Gallery',
        icon: ImageIcon,
        capability: 'gallery:manage',
      },
      { href: adminRoutes.posts(), label: 'Blog', icon: FileText, capability: 'posts:manage' },
    ],
  },
  {
    label: 'Operations',
    items: [
      {
        href: adminRoutes.bookings(),
        label: 'Bookings',
        icon: CalendarCheck,
        badgeKey: 'bookings',
        capability: 'bookings:read',
      },
      {
        href: adminRoutes.reviews(),
        label: 'Reviews',
        icon: MessageSquare,
        capability: 'reviews:moderate',
      },
      {
        href: adminRoutes.messages(),
        label: 'Messages',
        icon: Inbox,
        badgeKey: 'messages',
        capability: 'messages:manage',
      },
      {
        href: adminRoutes.newsletter(),
        label: 'Subscribers',
        icon: Mail,
        capability: 'newsletter:read',
      },
    ],
  },
  {
    label: 'People',
    items: [
      { href: adminRoutes.users(), label: 'Users', icon: Users, capability: 'users:manage' },
      {
        href: adminRoutes.roles(),
        label: 'Roles & Permissions',
        icon: LockKeyhole,
        capability: 'roles:manage',
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        href: adminRoutes.settings(),
        label: 'Settings',
        icon: Settings,
        capability: 'settings:manage',
      },
      { href: adminRoutes.audit(), label: 'Audit Logs', icon: Shield, capability: 'audit:read' },
      { href: adminRoutes.jobs(), label: 'Jobs & Sync', icon: Cog, capability: 'jobs:view' },
      {
        href: adminRoutes.featureFlags(),
        label: 'Feature Flags',
        icon: SlidersHorizontal,
        capability: 'featureFlags:manage',
      },
    ],
  },
];

const quickCreateItems = [
  {
    capability: 'tours:write' as const,
    href: adminRoutes.newTour(),
    label: 'New tour',
    icon: PlusCircle,
  },
  {
    capability: 'posts:manage' as const,
    href: adminRoutes.newPost(),
    label: 'New post',
    icon: FileText,
  },
  {
    capability: 'taxonomy:manage' as const,
    href: adminRoutes.newDestination(),
    label: 'New destination',
    icon: Globe,
  },
];

export default function AdminSidebar({
  unreadMessageCount,
  adminRole,
  isMobile = false,
  className,
  pendingBookingCount: pendingBookingCountProp,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const effectiveRole = user?.role ?? adminRole;

  // Use prop value if provided (from shared counter hook), otherwise fall back to local query
  const { data: localPendingData } = useQuery({
    queryKey: adminQueryKeys.bookings.badge('PENDING'),
    queryFn: () => adminApi.bookings({ status: 'PENDING', limit: '1' }),
    staleTime: 60_000,
    enabled: pendingBookingCountProp === undefined,
  });
  const pendingBookingCount = pendingBookingCountProp ?? localPendingData?.pagination?.total ?? 0;
  const visibleNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasAdminCapability(effectiveRole, item.capability)),
    }))
    .filter((group) => group.items.length > 0);
  const visibleQuickCreateItems = quickCreateItems.filter((item) =>
    hasAdminCapability(effectiveRole, item.capability)
  );

  return (
    <Sidebar variant="floating" collapsible={isMobile ? 'none' : 'icon'} className={cn(className)}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="hover:bg-transparent active:bg-transparent"
              asChild
            >
              <Link href={adminRoutes.dashboard()}>
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={120}
                  height={40}
                  style={{ width: 'auto', height: 'auto' }}
                  className="object-contain group-data-[collapsible=icon]:hidden"
                />
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={28}
                  height={28}
                  style={{ width: 'auto', height: 'auto' }}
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

        {visibleQuickCreateItems.length > 0 ? (
          <SidebarGroup role="group" aria-label="Quick Create">
            <SidebarGroupLabel>Quick Create</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleQuickCreateItems.map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton asChild variant="outline" tooltip={item.label}>
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
      </SidebarContent>

      <SidebarFooter>
        <Separator />
        <AdminSystemStatusFooter />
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
