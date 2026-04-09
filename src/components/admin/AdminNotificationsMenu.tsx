'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { notificationsApi } from '@/lib/api-client';

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function AdminNotificationsMenu() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const notificationsQuery = useQuery({
    queryKey: adminQueryKeys.shell.notifications(),
    queryFn: () => notificationsApi.list({ limit: '6' }),
    staleTime: 20_000,
  });

  const notifications = notificationsQuery.data?.notifications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  const refreshNotifications = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.shell.notifications() });
  };

  const handleOpenNotification = async (id: string, href?: string | null) => {
    try {
      await notificationsApi.markRead(id);
      await refreshNotifications();

      if (href) {
        router.push(href);
      }
    } catch {
      if (href) {
        router.push(href);
      }
    }
  };

  const handleClearRead = async () => {
    await notificationsApi.clearRead();
    await refreshNotifications();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open notifications" className="relative">
          <Bell className="size-4" />
          {unreadCount > 0 ? (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem]">
        <DropdownMenuLabel className="flex items-center justify-between gap-3">
          <span>Notifications</span>
          <span className="text-xs font-normal text-slate-500">{unreadCount} unread</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {notificationsQuery.isLoading ? (
          <DropdownMenuItem disabled>Loading notifications...</DropdownMenuItem>
        ) : notifications.length > 0 ? (
          notifications.map((notification) => (
            <DropdownMenuItem
              key={notification.id}
              className="flex flex-col items-start gap-1 py-3"
              onSelect={(event) => {
                event.preventDefault();
                void handleOpenNotification(notification.id, notification.actionUrl);
              }}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <span className="text-sm font-medium">{notification.title}</span>
                {!notification.read ? (
                  <span className="mt-1 size-2 rounded-full bg-blue-500" />
                ) : null}
              </div>
              <span className="line-clamp-2 text-xs text-slate-500">{notification.message}</span>
              <span className="text-[11px] text-slate-400">
                {formatDate(notification.createdAt)}
              </span>
            </DropdownMenuItem>
          ))
        ) : (
          <DropdownMenuItem disabled>No notifications yet.</DropdownMenuItem>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            void handleClearRead();
          }}
        >
          Clear read items
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={notifications.find((item) => item.actionUrl)?.actionUrl ?? '/admin/messages'}>
            Open latest destination
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
