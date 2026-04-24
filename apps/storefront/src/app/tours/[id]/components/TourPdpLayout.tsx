import React from 'react';

interface TourPdpLayoutProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
  className?: string;
  mainClassName?: string;
}

export function TourPdpLayout({
  children,
  sidebar,
  className = '',
  mainClassName = '',
}: TourPdpLayoutProps) {
  return (
    <div
      className={`gyg-pdp-layout grid gap-7 lg:grid-cols-[minmax(0,720px)_320px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,760px)_336px] ${className}`}
    >
      <div className={`order-1 min-w-0 ${mainClassName}`}>{children}</div>
      <aside className="tour-detail-sidebar tour-detail-sidebar-offset order-2 lg:sticky lg:self-start">
        {sidebar}
      </aside>
    </div>
  );
}
