import type { AdminAuditLog } from '@/lib/api-client';

function encodeSegment(value: string) {
  return encodeURIComponent(value);
}

function readMetadataString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function readAuditMetadataSlug(log: Pick<AdminAuditLog, 'metadata'>) {
  const metadata = log.metadata as Record<string, unknown> | null | undefined;

  if (!metadata) {
    return undefined;
  }

  return (
    readMetadataString(metadata.slug) ||
    readMetadataString((metadata.after as Record<string, unknown> | undefined)?.slug) ||
    readMetadataString((metadata.before as Record<string, unknown> | undefined)?.slug)
  );
}

function readAuditMetadataString(log: Pick<AdminAuditLog, 'metadata'>, key: string) {
  const metadata = log.metadata as Record<string, unknown> | null | undefined;

  if (!metadata) {
    return undefined;
  }

  return readMetadataString(metadata[key]);
}

export const adminRoutes = {
  dashboard: () => '/admin',
  homepage: () => '/admin/homepage',
  tours: () => '/admin/tours',
  newTour: () => '/admin/tours/new',
  tour: (id: string) => `/admin/tours/${encodeSegment(id)}`,
  tourOptions: (id: string) => `/admin/tours/${encodeSegment(id)}/options`,
  tourOptionNew: (id: string) => `/admin/tours/${encodeSegment(id)}/options/new`,
  tourOptionEdit: (id: string, optionId: string) =>
    `/admin/tours/${encodeSegment(id)}/options/${encodeSegment(optionId)}`,
  categories: () => '/admin/categories',
  destinations: () => '/admin/destinations',
  newDestination: () => '/admin/destinations?create=1',
  locations: () => '/admin/locations',
  gallery: () => '/admin/gallery',
  posts: () => '/admin/posts',
  newPost: () => '/admin/posts/new',
  post: (slug: string) => `/admin/posts/${encodeSegment(slug)}`,
  bookings: () => '/admin/bookings',
  booking: (id: string) => `/admin/bookings/${encodeSegment(id)}`,
  reviews: () => '/admin/reviews',
  messages: () => '/admin/messages',
  newsletter: () => '/admin/newsletter',
  users: () => '/admin/users',
  user: (id: string) => `/admin/users/${encodeSegment(id)}`,
  roles: () => '/admin/roles',
  settings: () => '/admin/settings',
  audit: () => '/admin/audit',
  jobs: () => '/admin/jobs',
  featureFlags: () => '/admin/feature-flags',
} as const;

export function resolveAdminTargetHref(
  log: Pick<AdminAuditLog, 'targetType' | 'targetId' | 'metadata'>
) {
  switch (log.targetType) {
    case 'Tour':
      return log.targetId ? adminRoutes.tour(log.targetId) : adminRoutes.tours();
    case 'Post': {
      const slug = readAuditMetadataSlug(log) || readMetadataString(log.targetId);
      return slug ? adminRoutes.post(slug) : adminRoutes.posts();
    }
    case 'Homepage':
      return adminRoutes.homepage();
    case 'Booking':
      return log.targetId ? adminRoutes.booking(log.targetId) : adminRoutes.bookings();
    case 'Review':
      return adminRoutes.reviews();
    case 'User':
      return log.targetId ? adminRoutes.user(log.targetId) : adminRoutes.users();
    case 'TourOption': {
      const tourId = readAuditMetadataString(log, 'tourId');
      return tourId && log.targetId
        ? adminRoutes.tourOptionEdit(tourId, log.targetId)
        : adminRoutes.tours();
    }
    case 'Destination':
      return adminRoutes.destinations();
    case 'TourLocation':
      return adminRoutes.locations();
    case 'GalleryImage':
      return adminRoutes.gallery();
    case 'SiteSetting':
      return adminRoutes.settings();
    default:
      return adminRoutes.dashboard();
  }
}
