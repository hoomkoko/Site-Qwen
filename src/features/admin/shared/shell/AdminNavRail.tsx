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
  SidebarSeparator,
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
    <Sidebar variant="sidebar" collapsible={isMobile ? 'none' : 'icon'} className={cn(className)}>
      <SidebarHeader className="gap-3 px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="rounded-xl px-2 hover:bg-transparent active:bg-transparent"
              asChild
            >
              <Link href="/admin">
                <div className="flex items-center gap-3">
                  <Image
                    src="/logolar/SealandLogo.png"
                    alt="SeaLand"
                    width={30}
                    height={30}
                    className="h-auto w-auto object-contain"
                  />
                  <div className="group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-semibold text-slate-900">SeaLand Admin</p>
                    <p className="text-xs text-slate-500">Operations workspace</p>
                  </div>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-5 px-2 pb-4">
        {navGroups.map((group) => (
          <SidebarGroup key={group.id} className="gap-2 px-0">
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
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
          <div className="flex flex-col gap-2 group-data-[collapsible=icon]:hidden">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
              Quick create
            </p>
            <SidebarMenu>
              {quickCreateItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild variant="outline" size="sm" tooltip={item.label}>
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

        <SidebarSeparator className="group-data-[collapsible=icon]:hidden" />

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
