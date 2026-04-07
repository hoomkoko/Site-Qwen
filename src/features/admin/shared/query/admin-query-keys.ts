export const adminQueryKeys = {
  all: ['admin'] as const,
  dashboard: {
    all: ['admin', 'dashboard'] as const,
    summary: () => ['admin', 'dashboard', 'summary'] as const,
    bookings: () => ['admin', 'dashboard', 'bookings'] as const,
    reviews: () => ['admin', 'dashboard', 'reviews'] as const,
    posts: () => ['admin', 'dashboard', 'posts'] as const,
    tours: () => ['admin', 'dashboard', 'tours'] as const,
  },
  tours: {
    all: ['admin', 'tours'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'tours', 'list', params] as const,
  },
  bookings: {
    all: ['admin', 'bookings'] as const,
    list: (page: number, status?: string, paymentStatus?: string) =>
      ['admin', 'bookings', 'list', { page, status, paymentStatus }] as const,
    badge: (status: string) => ['admin', 'bookings', 'badge', { status }] as const,
  },
  users: {
    all: ['admin', 'users'] as const,
    list: (page: number) => ['admin', 'users', 'list', { page }] as const,
  },
  reviews: {
    all: ['admin', 'reviews'] as const,
    list: (page: number) => ['admin', 'reviews', 'list', { page }] as const,
    tours: () => ['admin', 'reviews', 'tours'] as const,
  },
  newsletter: {
    all: ['admin', 'newsletter'] as const,
    list: (page: number) => ['admin', 'newsletter', 'list', { page }] as const,
  },
  destinations: {
    all: ['admin', 'destinations'] as const,
    list: () => ['admin', 'destinations', 'list'] as const,
    tours: () => ['admin', 'destinations', 'tours'] as const,
  },
  locations: {
    all: ['admin', 'locations'] as const,
    list: () => ['admin', 'locations', 'list'] as const,
  },
  gallery: {
    all: ['admin', 'gallery'] as const,
    list: () => ['admin', 'gallery', 'list'] as const,
  },
  posts: {
    all: ['admin', 'posts'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'posts', 'list', params] as const,
  },
  homepage: {
    all: ['admin', 'homepage'] as const,
    detail: () => ['admin', 'homepage', 'detail'] as const,
  },
  categories: {
    all: ['admin', 'categories'] as const,
    list: () => ['admin', 'categories', 'list'] as const,
  },
  messages: {
    all: ['admin', 'messages'] as const,
    list: (page: number, unreadOnly: boolean) =>
      ['admin', 'messages', 'list', { page, unreadOnly }] as const,
  },
  settings: {
    all: ['admin', 'settings'] as const,
    detail: () => ['admin', 'settings', 'detail'] as const,
  },
  audit: {
    all: ['admin', 'audit'] as const,
    list: (page: number, action: string, targetType: string) =>
      ['admin', 'audit', 'list', { page, action, targetType }] as const,
  },
} as const;
