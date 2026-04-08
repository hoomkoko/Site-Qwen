'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, Plus, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAdminRoleLabel } from '@/features/admin/shared/utils/permissions';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AdminTopbarProps {
  fallbackUserName?: string | null;
  fallbackRoleLabel?: string;
}

export default function AdminTopbar({ fallbackUserName, fallbackRoleLabel }: AdminTopbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const searchValue = searchParams.get('q') ?? '';

  const updateSearch = (nextValue: string) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (nextValue.trim()) {
        params.set('q', nextValue);
      } else {
        params.delete('q');
      }

      const queryString = params.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    });
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
    router.refresh();
  };

  const displayName = user?.name ?? fallbackUserName ?? 'Admin';
  const roleLabel = user?.role ? getAdminRoleLabel(user.role) : (fallbackRoleLabel ?? 'Admin');

  return (
    <header className="admin-topbar bg-background flex h-16 shrink-0 items-center gap-3 px-4 lg:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />

      <div className="relative w-72">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" />
        <Input
          type="search"
          value={searchValue}
          onChange={(event) => updateSearch(event.target.value)}
          placeholder="Search this admin page..."
          className="pl-9 shadow-none"
          aria-label="Search the current admin page"
          data-pending={isPending}
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <Button size="sm" asChild>
          <Link href="/admin/add-tour">
            <Plus data-icon="inline-start" />
            New Tour
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative flex items-center gap-2 px-2">
              <span className="hidden text-right text-sm sm:block">
                <span className="block leading-tight font-semibold">{displayName}</span>
                <span className="text-muted-foreground block text-xs">{roleLabel}</span>
              </span>
              <Avatar className="size-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuItem onSelect={handleLogout}>
                <LogOut data-icon="inline-start" />
                Log Out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
