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
    <div className="mt-6 grid gap-8 md:grid-cols-[1fr_360px]">
      {/* LEFT COLUMN: Main Content */}
      <div className="order-1 min-w-0">{children}</div>

      {/* RIGHT COLUMN: Sticky Booking Sidebar */}
      <aside className="tour-detail-sidebar tour-detail-sidebar-offset order-2 lg:sticky lg:self-start">
        {sidebar}
      </aside>
    </div>
  );
}
