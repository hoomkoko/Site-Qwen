import React from 'react';

interface TourPdpLayoutProps {
  children: React.ReactNode;
  sidebar: React.ReactNode;
}

/**
 * Two-column PDP layout: main content left, sticky booking sidebar right.
 * On mobile, sidebar renders after main content (or as sticky bottom bar).
 */
export function TourPdpLayout({ children, sidebar }: TourPdpLayoutProps) {
  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_344px] xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* LEFT COLUMN: Main Content */}
      <div className="order-1 min-w-0">{children}</div>

      {/* RIGHT COLUMN: Sticky Booking Sidebar */}
      <aside className="tour-detail-sidebar tour-detail-sidebar-offset order-2 lg:sticky lg:self-start">
        {sidebar}
      </aside>
    </div>
  );
}
