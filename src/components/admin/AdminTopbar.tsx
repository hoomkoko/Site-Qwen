'use client';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LogOut, Plus, Search, ExternalLink } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { AdminBreadcrumbs, AdminCommandMenu } from '@/features/admin/shared/components';
import { AdminSidebarMobileTrigger } from '@/components/admin/AdminSidebarMobile';
import AdminNotificationsMenu from '@/components/admin/AdminNotificationsMenu';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { getAdminRoleLabel, hasAdminCapability } from '@/features/admin/shared/utils/permissions';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const ENVIRONMENT = (process.env.NEXT_PUBLIC_ADMIN_ENV ?? 'production') as string;

const envBadgeVariant: Record<string, { className: string; label: string }> = {
  production: { className: 'bg-green-100 text-green-700 border-green-200', label: 'PROD' },
  staging: { className: 'bg-amber-100 text-amber-700 border-amber-200', label: 'STG' },
  development: { className: 'bg-blue-100 text-blue-700 border-blue-200', label: 'DEV' },
};

function EnvBadge() {
  if (ENVIRONMENT === 'production') return null;

  const config = envBadgeVariant[ENVIRONMENT] ?? envBadgeVariant.production;

  return (
    <Badge variant="outline" className={config.className} title={`${ENVIRONMENT} environment`}>
      {config.label}
    </Badge>
  );
}

interface AdminTopbarProps {
  fallbackUserName?: string | null;
  fallbackUserRole?: string | null;
  fallbackRoleLabel?: string;
}

export default function AdminTopbar({
  fallbackUserName,
  fallbackUserRole,
  fallbackRoleLabel,
}: AdminTopbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isCommandOpen, setIsCommandOpen] = useState(false);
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
  const effectiveRole = user?.role ?? fallbackUserRole;
  const roleLabel = user?.role ? getAdminRoleLabel(user.role) : (fallbackRoleLabel ?? 'Admin');
  const canCreateTours = hasAdminCapability(effectiveRole, 'tours:write');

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

  return (
    <>
      <header className="admin-topbar bg-background/90 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-20 border-b border-slate-200/80 backdrop-blur">
        <div className="flex min-h-16 flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
          {/* Mobile menu trigger */}
          <AdminSidebarMobileTrigger className="lg:hidden" adminRole={effectiveRole} />

          {/* Desktop sidebar trigger */}
          <SidebarTrigger className="-ml-1 hidden lg:flex" />
          <Separator orientation="vertical" className="mr-1 hidden h-4 lg:block" />

          <div className="hidden min-w-0 flex-1 md:block">
            <AdminBreadcrumbs />
          </div>

          {/* Inline filter search — shows only on desktop */}
          <div className="relative hidden w-full min-w-[14rem] flex-1 md:block xl:max-w-xs xl:flex-none">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" />
            <Input
              type="search"
              value={searchValue}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Filter this page..."
              className="pl-9 shadow-none"
              aria-label="Filter the current admin page"
              data-pending={isPending}
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <EnvBadge />

            <AdminNotificationsMenu />

            {/* Open public site */}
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

            {/* Command menu */}
            <Button
              variant="outline"
              className="hidden items-center gap-2 md:inline-flex"
              onClick={() => setIsCommandOpen(true)}
            >
              <Search data-icon="inline-start" />
              Command Menu
              <span className="text-muted-foreground rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px]">
                Ctrl K
              </span>
            </Button>

            {canCreateTours ? (
              <Button size="sm" asChild>
                <Link href={adminRoutes.newTour()}>
                  <Plus data-icon="inline-start" />
                  <span className="hidden sm:inline">New Tour</span>
                  <span className="sm:hidden">New</span>
                </Link>
              </Button>
            ) : null}

            {/* User dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative flex items-center gap-2 px-2"
                  aria-label="Admin menu"
                >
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
