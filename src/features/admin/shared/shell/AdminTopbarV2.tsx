'use client';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ExternalLink, LogOut, Plus, Search } from 'lucide-react';

import { AdminSidebarMobileTrigger } from '@/components/admin/AdminSidebarMobile';
import AdminNotificationsMenu from '@/components/admin/AdminNotificationsMenu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/context/AuthContext';
import { AdminBreadcrumbs, AdminCommandMenu } from '@/features/admin/shared/components';
import { getVisibleAdminQuickCreate } from '@/features/admin/shared/shell/admin-navigation';
import { getAdminRoleLabel } from '@/features/admin/shared/utils/permissions';

const ENVIRONMENT = (process.env.NEXT_PUBLIC_ADMIN_ENV ?? 'production') as string;

const envBadgeTone: Record<string, string> = {
  production: '',
  staging: 'border-amber-200 bg-amber-50 text-amber-700',
  development: 'border-sky-200 bg-sky-50 text-sky-700',
};

function EnvironmentBadge() {
  if (ENVIRONMENT === 'production') {
    return null;
  }

  return (
    <Badge variant="outline" className={envBadgeTone[ENVIRONMENT] ?? envBadgeTone.production}>
      {ENVIRONMENT.toUpperCase()}
    </Badge>
  );
}

export interface AdminTopbarV2Props {
  fallbackUserName?: string | null;
  fallbackUserRole?: string | null;
  fallbackRoleLabel?: string;
}

export default function AdminTopbarV2({
  fallbackUserName,
  fallbackUserRole,
  fallbackRoleLabel,
}: AdminTopbarV2Props) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const searchValue = searchParams.get('q') ?? '';

  const displayName = user?.name ?? fallbackUserName ?? 'Admin';
  const effectiveRole = user?.role ?? fallbackUserRole;
  const roleLabel = user?.role ? getAdminRoleLabel(user.role) : (fallbackRoleLabel ?? 'Admin');
  const quickCreateItems = getVisibleAdminQuickCreate(effectiveRole);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const isCommandShortcut =
        (event.code === 'KeyK' || event.key.toLowerCase() === 'k') &&
        (event.metaKey || event.ctrlKey);

      if (!isCommandShortcut || event.repeat) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setIsCommandOpen(true);
    };

    document.addEventListener('keydown', handleKeydown, { capture: true });
    return () => document.removeEventListener('keydown', handleKeydown, { capture: true });
  }, []);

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

  return (
    <>
      <header className="admin-topbar">
        <div className="flex min-h-[4.5rem] flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
          <AdminSidebarMobileTrigger className="lg:hidden" adminRole={effectiveRole} />
          <SidebarTrigger className="-ml-1 hidden lg:flex" />
          <Separator orientation="vertical" className="mr-1 hidden h-4 lg:block" />

          <div className="hidden min-w-0 flex-1 lg:block">
            <AdminBreadcrumbs />
          </div>

          <div className="relative hidden w-full min-w-[15rem] flex-1 xl:block xl:max-w-sm xl:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchValue}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Search or filter this route..."
              className="pl-10"
              aria-label="Search or filter the current admin page"
              data-pending={isPending}
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <EnvironmentBadge />

            {quickCreateItems.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm">
                    <Plus data-icon="inline-start" />
                    Create
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>Quick create</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    {quickCreateItems.map((item) => (
                      <DropdownMenuItem
                        key={item.href}
                        onSelect={() => {
                          router.push(item.href);
                        }}
                      >
                        <item.icon />
                        <div className="flex flex-col gap-0.5">
                          <span>{item.label}</span>
                          <span className="text-xs text-slate-500">{item.description}</span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hidden md:inline-flex"
                    onClick={() => setIsCommandOpen(true)}
                    aria-label="Command menu (Ctrl K)"
                  >
                    <Search className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Command menu{' '}
                  <span className="ml-1 rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">
                    Ctrl K
                  </span>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <AdminNotificationsMenu />

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" asChild>
                    <Link href="/" aria-label="Open public site">
                      <ExternalLink className="size-4" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Open public site</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative flex items-center gap-2 rounded-2xl px-2"
                  aria-label="Admin menu"
                >
                  <span className="hidden text-right text-sm sm:block">
                    <span className="block leading-tight font-semibold">{displayName}</span>
                    <span className="text-muted-foreground block text-xs">{roleLabel}</span>
                  </span>
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>
                  <div className="flex flex-col gap-0.5">
                    <span>{displayName}</span>
                    <span className="text-xs font-normal text-slate-500">{roleLabel}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onSelect={handleLogout}>
                    <LogOut data-icon="inline-start" />
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <AdminCommandMenu
        adminRole={effectiveRole}
        open={isCommandOpen}
        onOpenChange={setIsCommandOpen}
      />
    </>
  );
}
