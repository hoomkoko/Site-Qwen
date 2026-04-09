'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarCheck,
  FilePenLine,
  FileText,
  Globe,
  Home,
  Inbox,
  LayoutDashboard,
  Map,
  MessageSquare,
  PlusCircle,
  Settings,
  Shield,
  Users,
  Cog,
  LockKeyhole,
  SlidersHorizontal,
} from 'lucide-react';

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { adminApi } from '@/lib/api-client';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import {
  hasAdminCapability,
  type AdminCapability,
} from '@/features/admin/shared/utils/permissions';

type CommandEntry = {
  capability?: AdminCapability;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string[];
  label: string;
  shortcut?: string;
};

type LiveResult = {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: string;
  group: 'tours' | 'bookings' | 'posts' | 'users';
};

const createEntries: CommandEntry[] = [
  {
    capability: 'tours:write',
    href: adminRoutes.newTour(),
    icon: PlusCircle,
    label: 'New tour',
    shortcut: 'N T',
    keywords: ['tour', 'create', 'new'],
  },
  {
    capability: 'posts:manage',
    href: adminRoutes.newPost(),
    icon: FilePenLine,
    label: 'New post',
    shortcut: 'N P',
    keywords: ['blog', 'post', 'create', 'new'],
  },
  {
    capability: 'taxonomy:manage',
    href: adminRoutes.newDestination(),
    icon: Globe,
    label: 'New destination',
    shortcut: 'N D',
    keywords: ['destination', 'create', 'new'],
  },
];

const navigationEntries: CommandEntry[] = [
  {
    capability: 'dashboard:view',
    href: adminRoutes.dashboard(),
    icon: LayoutDashboard,
    label: 'Dashboard',
    shortcut: 'G D',
    keywords: ['overview', 'home'],
  },
  {
    capability: 'homepage:manage',
    href: adminRoutes.homepage(),
    icon: Home,
    label: 'Homepage modules',
    shortcut: 'G H',
    keywords: ['homepage', 'cms', 'hero'],
  },
  {
    capability: 'tours:read',
    href: adminRoutes.tours(),
    icon: Map,
    label: 'Tour inventory',
    shortcut: 'G T',
    keywords: ['tours', 'inventory', 'catalog'],
  },
  {
    capability: 'bookings:read',
    href: adminRoutes.bookings(),
    icon: CalendarCheck,
    label: 'Bookings',
    shortcut: 'G B',
    keywords: ['orders', 'reservations'],
  },
  {
    capability: 'reviews:moderate',
    href: adminRoutes.reviews(),
    icon: MessageSquare,
    label: 'Reviews',
    shortcut: 'G R',
    keywords: ['moderation', 'reviews'],
  },
  {
    capability: 'messages:manage',
    href: adminRoutes.messages(),
    icon: Inbox,
    label: 'Messages',
    shortcut: 'G M',
    keywords: ['inbox', 'support', 'messages'],
  },
  {
    capability: 'users:manage',
    href: adminRoutes.users(),
    icon: Users,
    label: 'Users',
    shortcut: 'G U',
    keywords: ['people', 'accounts'],
  },
  {
    capability: 'roles:manage',
    href: adminRoutes.roles(),
    icon: LockKeyhole,
    label: 'Roles & permissions',
    shortcut: 'G P',
    keywords: ['roles', 'permissions', 'rbac'],
  },
  {
    capability: 'settings:manage',
    href: adminRoutes.settings(),
    icon: Settings,
    label: 'Settings',
    shortcut: 'G S',
    keywords: ['configuration', 'settings'],
  },
  {
    capability: 'audit:read',
    href: adminRoutes.audit(),
    icon: Shield,
    label: 'Audit logs',
    shortcut: 'G A',
    keywords: ['history', 'audit', 'logs'],
  },
  {
    capability: 'jobs:view',
    href: adminRoutes.jobs(),
    icon: Cog,
    label: 'Jobs & Sync',
    shortcut: 'G J',
    keywords: ['sync', 'background', 'jobs', 'tasks'],
  },
  {
    capability: 'featureFlags:manage',
    href: adminRoutes.featureFlags(),
    icon: SlidersHorizontal,
    label: 'Feature flags',
    shortcut: 'G F',
    keywords: ['rollout', 'experiment', 'flags'],
  },
  {
    href: '/',
    icon: FileText,
    label: 'Open public site',
    shortcut: 'G W',
    keywords: ['website', 'public', 'site'],
  },
];

function filterEntries(entries: CommandEntry[], role: string | null | undefined) {
  return entries.filter((entry) =>
    entry.capability ? hasAdminCapability(role, entry.capability) : true
  );
}

function useLiveSearch(query: string, adminRole: string | null | undefined) {
  const canSearchTours = hasAdminCapability(adminRole, 'tours:read');
  const canSearchPosts = hasAdminCapability(adminRole, 'posts:manage');
  const canSearchBookings = hasAdminCapability(adminRole, 'bookings:read');
  const canSearchUsers = hasAdminCapability(adminRole, 'users:manage');

  const { data: toursData } = useQuery({
    queryKey: ['admin', 'command', 'tours', query],
    queryFn: () => adminApi.tours({ q: query, limit: '5' }),
    enabled: query.length >= 2 && canSearchTours,
    staleTime: 15_000,
  });

  const { data: postsData } = useQuery({
    queryKey: ['admin', 'command', 'posts', query],
    queryFn: () => adminApi.posts({ q: query, limit: '5' }),
    enabled: query.length >= 2 && canSearchPosts,
    staleTime: 15_000,
  });

  const { data: bookingsData } = useQuery({
    queryKey: ['admin', 'command', 'bookings', query],
    queryFn: () => adminApi.bookings({ q: query, limit: '5' }),
    enabled: query.length >= 2 && canSearchBookings,
    staleTime: 15_000,
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin', 'command', 'users', query],
    queryFn: () => adminApi.users({ q: query, limit: '5' }),
    enabled: query.length >= 2 && canSearchUsers,
    staleTime: 15_000,
  });

  const results: LiveResult[] = useMemo(() => {
    const items: LiveResult[] = [];

    if (toursData?.tours) {
      toursData.tours.forEach((tour) => {
        items.push({
          id: `tour-${tour.id}`,
          label: tour.title,
          href: adminRoutes.tour(tour.id),
          icon: Map,
          meta: tour.category?.name,
          group: 'tours',
        });
      });
    }

    if (postsData?.posts) {
      postsData.posts.forEach((post) => {
        items.push({
          id: `post-${post.id}`,
          label: post.title ?? post.slug ?? 'Untitled post',
          href: adminRoutes.post(post.slug ?? post.id),
          icon: FileText,
          meta: post.status,
          group: 'posts',
        });
      });
    }

    if (bookingsData?.bookings) {
      bookingsData.bookings.forEach((booking) => {
        items.push({
          id: `booking-${booking.id}`,
          label: `Booking ${booking.id?.slice(0, 8) ?? booking.id}`,
          href: adminRoutes.booking(booking.id),
          icon: CalendarCheck,
          meta: booking.tour?.title ?? undefined,
          group: 'bookings',
        });
      });
    }

    if (usersData?.users) {
      usersData.users.forEach((u) => {
        items.push({
          id: `user-${u.id}`,
          label: u.name ?? u.email ?? 'Unknown user',
          href: adminRoutes.user(u.id),
          icon: Users,
          meta: u.email ?? undefined,
          group: 'users',
        });
      });
    }
    return items;
  }, [bookingsData, postsData, toursData, usersData]);

  return results;
}

function groupLabel(group: LiveResult['group']) {
  switch (group) {
    case 'tours':
      return 'Tours';
    case 'posts':
      return 'Blog posts';
    case 'bookings':
      return 'Bookings';
    case 'users':
      return 'Users';
  }
}

interface AdminCommandMenuProps {
  adminRole?: string | null;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function AdminCommandMenu({ adminRole, onOpenChange, open }: AdminCommandMenuProps) {
  const router = useRouter();
  const visibleCreateEntries = filterEntries(createEntries, adminRole);
  const visibleNavigationEntries = filterEntries(navigationEntries, adminRole);
  const [searchQuery, setSearchQuery] = useState('');
  const liveResults = useLiveSearch(searchQuery, adminRole);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      onOpenChange(next);
      if (!next) {
        setSearchQuery('');
      }
    },
    [onOpenChange]
  );

  const hasLiveResults = liveResults.length > 0 && searchQuery.length >= 2;

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandInput
        placeholder="Search tours, bookings, posts, users…"
        value={searchQuery}
        onValueChange={setSearchQuery}
      />
      <CommandList>
        <CommandEmpty>
          {searchQuery.length >= 2
            ? 'No matching records found.'
            : 'Start typing to search across the admin…'}
        </CommandEmpty>

        {/* Live data results */}
        {hasLiveResults ? (
          <>
            {Object.entries(
              liveResults.reduce<Record<string, LiveResult[]>>((acc, item) => {
                if (!acc[item.group]) acc[item.group] = [];
                acc[item.group].push(item);
                return acc;
              }, {})
            ).map(([group, items]) => (
              <CommandGroup key={group} heading={groupLabel(group as LiveResult['group'])}>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    onSelect={() => {
                      handleOpenChange(false);
                      router.push(item.href);
                    }}
                  >
                    <item.icon className="mr-2 size-4" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.meta ? (
                      <span className="text-muted-foreground ml-2 text-xs">{item.meta}</span>
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </>
        ) : (
          <>
            <CommandSeparator />

            <CommandGroup heading="Quick Create">
              {visibleCreateEntries.map((entry) => {
                const Icon = entry.icon;

                return (
                  <CommandItem
                    key={entry.label}
                    keywords={entry.keywords}
                    onSelect={() => {
                      handleOpenChange(false);
                      router.push(entry.href);
                    }}
                  >
                    <Icon />
                    <span>{entry.label}</span>
                    {entry.shortcut ? <CommandShortcut>{entry.shortcut}</CommandShortcut> : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Navigate">
              {visibleNavigationEntries.map((entry) => {
                const Icon = entry.icon;

                return (
                  <CommandItem
                    key={entry.label}
                    keywords={entry.keywords}
                    onSelect={() => {
                      handleOpenChange(false);
                      router.push(entry.href);
                    }}
                  >
                    <Icon />
                    <span>{entry.label}</span>
                    {entry.shortcut ? <CommandShortcut>{entry.shortcut}</CommandShortcut> : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
