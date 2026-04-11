'use client';

import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { cn } from '@/lib/utils';

const MOBILE_BREAKPOINT = 1024;

function subscribeToViewport(callback: () => void) {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const mediaQueryList = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mediaQueryList.addEventListener('change', callback);
  return () => mediaQueryList.removeEventListener('change', callback);
}

function getViewportSnapshot() {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.innerWidth < MOBILE_BREAKPOINT;
}

function useAdminMobile() {
  return useSyncExternalStore(subscribeToViewport, getViewportSnapshot, () => false);
}

export function AdminSidebarMobileTrigger({
  className,
  adminRole,
}: {
  className?: string;
  adminRole?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useAdminMobile();

  if (!isMobile) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn('size-9 lg:hidden', className)}
          aria-label="Open navigation menu"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0 [&>button]:hidden">
        <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
        <AdminSidebarMobileContent adminRole={adminRole} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

function AdminSidebarMobileContent({
  adminRole,
  onClose,
}: {
  adminRole?: string | null;
  onClose: () => void;
}) {
  const isMobile = useAdminMobile();
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    if (!isMobile) {
      onClose();
    }
  }, [isMobile, onClose]);

  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      onClose();
      previousPathnameRef.current = pathname;
      return;
    }

    previousPathnameRef.current = pathname;
  }, [onClose, pathname]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <span className="text-sm font-semibold">Navigation</span>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close navigation">
          <X className="size-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <AdminSidebar unreadMessageCount={0} adminRole={adminRole} isMobile />
      </div>
    </div>
  );
}

export function useIsAdminMobile() {
  return useAdminMobile();
}

export { MOBILE_BREAKPOINT };
