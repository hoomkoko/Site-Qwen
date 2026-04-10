'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';

import AdminSystemStatusFooter from '@/components/admin/AdminSystemStatusFooter';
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
import { useAuth } from '@/context/AuthContext';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  getVisibleAdminNavigation,
  getVisibleAdminQuickCreate,
} from '@/features/admin/shared/shell/admin-navigation';
import { adminApi } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export interface AdminNavRailProps {
  unreadMessageCount: number;
  adminRole?: string | null;
  isMobile?: boolean;
  className?: string;
  pendingBookingCount?: number;
}

export default function AdminNavRail({
  unreadMessageCount,
  adminRole,
  isMobile = false,
  className,
  pendingBookingCount: pendingBookingCountProp,
}: AdminNavRailProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const effectiveRole = user?.role ?? adminRole;

  const { data: localPendingData } = useQuery({
    queryKey: adminQueryKeys.bookings.badge('PENDING'),
    queryFn: () => adminApi.bookings({ status: 'PENDING', limit: '1' }),
    staleTime: 60_000,
    enabled: pendingBookingCountProp === undefined,
  });

  const pendingBookingCount = pendingBookingCountProp ?? localPendingData?.pagination?.total ?? 0;
  const navGroups = getVisibleAdminNavigation(effectiveRole);
  const quickCreateItems = getVisibleAdminQuickCreate(effectiveRole);

  return (
    <Sidebar variant="floating" collapsible={isMobile ? 'none' : 'icon'} className={cn(className)}>
      <SidebarHeader className="gap-4 px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="rounded-2xl px-2.5 hover:bg-transparent active:bg-transparent"
              asChild
            >
              <Link href="/admin">
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={124}
                  height={40}
                  className="h-auto w-auto object-contain group-data-[collapsible=icon]:hidden"
                />
                <Image
                  src="/logolar/SealandLogo.png"
                  alt="SeaLand"
                  width={30}
                  height={30}
                  className="hidden h-auto w-auto object-contain group-data-[collapsible=icon]:block"
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="admin-rail-summary group-data-[collapsible=icon]:hidden">
          <p className="admin-rail-summary__eyebrow">SeaLand Control</p>
          <p className="admin-rail-summary__title">Travel operations workspace</p>
          <p className="admin-rail-summary__copy">
            Catalog, content, bookings, and system health in one calm operator surface.
          </p>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-5 px-2 pb-4">
        {navGroups.map((group) => (
          <SidebarGroup key={group.id} className="gap-2 px-0">
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <p className="admin-nav-group-copy group-data-[collapsible=icon]:hidden">
              {group.description}
            </p>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                  const badgeCount =
                    item.badgeKey === 'bookings'
                      ? pendingBookingCount
                      : item.badgeKey === 'messages'
                        ? unreadMessageCount
                        : 0;

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                        <Link href={item.href}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badgeCount > 0 ? (
                        <SidebarMenuBadge>{badgeCount > 99 ? '99+' : badgeCount}</SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="gap-3 px-3 py-3">
        {quickCreateItems.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="admin-rail-footer-label group-data-[collapsible=icon]:hidden">
              Quick create
            </p>
            <SidebarMenu>
              {quickCreateItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild variant="outline" tooltip={item.label}>
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
        ) : null}

        <div className="group-data-[collapsible=icon]:hidden">
          <AdminSystemStatusFooter />
        </div>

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
