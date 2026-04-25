import React from 'react';

interface TourPdpLayoutProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
  className?: string;
  mainClassName?: string;
  sidebarFirstOnMobile?: boolean;
}

export function TourPdpLayout({
  children,
  sidebar,
  className = '',
  mainClassName = '',
  sidebarFirstOnMobile = false,
}: TourPdpLayoutProps) {
  const mainOrderClass = sidebarFirstOnMobile ? 'order-2 lg:order-1' : 'order-1';
  const sidebarOrderClass = sidebarFirstOnMobile ? 'order-1 lg:order-2' : 'order-2';

  return (
    <div
      className={`gyg-pdp-layout grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_380px] ${className}`}
    >
      <div className={`${mainOrderClass} min-w-0 ${mainClassName}`}>{children}</div>
      <aside
        className={`tour-detail-sidebar tour-detail-sidebar-offset ${sidebarOrderClass} lg:sticky lg:self-start`}
      >
        {sidebar}
      </aside>
    </div>
  );
}
