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
    detail: (id: string) => ['admin', 'tours', 'detail', id] as const,
  },
  bookings: {
    all: ['admin', 'bookings'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'bookings', 'list', params] as const,
    detail: (id: string) => ['admin', 'bookings', 'detail', id] as const,
    badge: (status: string) => ['admin', 'bookings', 'badge', { status }] as const,
  },
  users: {
    all: ['admin', 'users'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'users', 'list', params] as const,
    detail: (id: string) => ['admin', 'users', 'detail', id] as const,
  },
  roles: {
    all: ['admin', 'roles'] as const,
    detail: () => ['admin', 'roles', 'detail'] as const,
  },
  reviews: {
    all: ['admin', 'reviews'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'reviews', 'list', params] as const,
    tours: () => ['admin', 'reviews', 'tours'] as const,
  },
  newsletter: {
    all: ['admin', 'newsletter'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'newsletter', 'list', params] as const,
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
    detail: (slug: string) => ['admin', 'posts', 'detail', slug] as const,
  },
  jobs: {
    all: ['admin', 'jobs'] as const,
    list: () => ['admin', 'jobs', 'list'] as const,
  },
  featureFlags: {
    all: ['admin', 'feature-flags'] as const,
    list: () => ['admin', 'feature-flags', 'list'] as const,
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
    list: (params: Record<string, unknown>) => ['admin', 'messages', 'list', params] as const,
  },
  settings: {
    all: ['admin', 'settings'] as const,
    detail: () => ['admin', 'settings', 'detail'] as const,
  },
  audit: {
    all: ['admin', 'audit'] as const,
    list: (params: Record<string, unknown>) => ['admin', 'audit', 'list', params] as const,
  },
  shell: {
    all: ['admin', 'shell'] as const,
    notifications: () => ['admin', 'shell', 'notifications'] as const,
    systemHealth: () => ['admin', 'shell', 'system-health'] as const,
  },
} as const;
