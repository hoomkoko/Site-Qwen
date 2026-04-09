'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';

type BreadcrumbEntry = {
  href?: string;
  label: string;
};

const staticLabels: Record<string, string> = {
  homepage: 'Homepage',
  tours: 'Tours',
  categories: 'Categories',
  destinations: 'Destinations',
  locations: 'Locations',
  gallery: 'Gallery',
  posts: 'Blog posts',
  bookings: 'Bookings',
  reviews: 'Reviews',
  messages: 'Messages',
  newsletter: 'Newsletter',
  users: 'Users',
  roles: 'Roles & Permissions',
  settings: 'Settings',
  audit: 'Audit logs',
  jobs: 'Jobs',
  'feature-flags': 'Feature flags',
  options: 'Options',
  new: 'New',
};

function getDynamicLabel(segment: string, previousSegment?: string) {
  switch (previousSegment) {
    case 'tours':
      return segment === 'new' ? 'New tour' : 'Tour editor';
    case 'posts':
      return segment === 'new' ? 'New post' : 'Post editor';
    case 'users':
      return 'User detail';
    case 'bookings':
      return 'Booking detail';
    case 'jobs':
      return 'Jobs & Sync';
    default:
      return decodeURIComponent(segment);
  }
}

function buildBreadcrumbs(pathname: string): BreadcrumbEntry[] {
  const segments = pathname.split('/').filter(Boolean);
  const isDashboardRoute = segments.length <= 1;
  const entries: BreadcrumbEntry[] = [
    { href: isDashboardRoute ? undefined : adminRoutes.dashboard(), label: 'Dashboard' },
  ];

  if (isDashboardRoute) {
    return entries;
  }

  const adminSegments = segments.slice(1);

  adminSegments.forEach((segment, index) => {
    const previousSegment = adminSegments[index - 1];
    const isLast = index === adminSegments.length - 1;
    const href = `/admin/${adminSegments.slice(0, index + 1).join('/')}`;

    let label = staticLabels[segment] ?? getDynamicLabel(segment, previousSegment);

    if (segment === 'new' && previousSegment === 'tours') {
      label = 'New tour';
    }

    if (segment === 'new' && previousSegment === 'posts') {
      label = 'New post';
    }

    entries.push({
      href: isLast ? undefined : href,
      label,
    });
  });

  return entries;
}

export function AdminBreadcrumbs() {
  const pathname = usePathname();
  const items = buildBreadcrumbs(pathname || adminRoutes.dashboard());

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, index) => (
          <BreadcrumbItem key={`${item.label}-${index}`}>
            {item.href ? (
              <BreadcrumbLink asChild>
                <Link href={item.href}>{item.label}</Link>
              </BreadcrumbLink>
            ) : (
              <BreadcrumbPage>{item.label}</BreadcrumbPage>
            )}
            {index < items.length - 1 ? <BreadcrumbSeparator /> : null}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
