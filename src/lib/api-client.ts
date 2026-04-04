const BASE = '';

/** Read the csrf_token cookie value (set by middleware on every response) */
export function getCsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);
  return match?.[1] || undefined;
}

async function request<T = unknown>(url: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    const csrfToken = getCsrfToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
      ...(options?.headers as Record<string, string>),
    };
    res = await fetch(`${BASE}${url}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('Network error — please check your connection', 0);
  }

  const data = await res.json();
  if (!res.ok) {
    // 401 on non-session-check endpoints → redirect to login
    if (res.status === 401 && typeof window !== 'undefined' && !url.includes('/api/auth/me')) {
      window.location.href = '/login?expired=1';
    }
    throw new ApiError(data.error || 'Request failed', res.status, data);
  }
  return data as T;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// ─── AUTH ────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  register: (email: string, password: string, name: string, captchaToken?: string) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, captchaToken }),
    }),

  logout: () => request('/api/auth/logout', { method: 'POST' }),

  me: () => request('/api/auth/me'),
};

// ─── PROFILE ────────────────────────────────────────────────

export const profileApi = {
  get: () => request('/api/profile'),

  update: (data: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    image?: string;
  }) => request('/api/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

// ─── TOURS ──────────────────────────────────────────────────

export const toursApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/tours${qs}`);
  },

  get: (idOrSlug: string) => request(`/api/tours/${encodeURIComponent(idOrSlug)}`),

  create: (data: Record<string, unknown>) =>
    request('/api/tours', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request(`/api/tours/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) => request(`/api/tours/${id}`, { method: 'DELETE' }),
};

// ─── BOOKINGS ───────────────────────────────────────────────

export const bookingsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/bookings${qs}`);
  },

  get: (id: string) => request(`/api/bookings/${id}`),

  create: (data: {
    cartItems: Array<{
      cartId?: string;
      tourId: string;
      date?: string | null;
      time?: string | null;
      language?: string | null;
      option?: { id?: string; label: string } | null;
      addons?: string[];
      bookingAnswers?: Record<string, string>;
      adultCount?: number;
      childCount?: number;
      infantCount?: number;
    }>;
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    promoCode?: string;
  }) => request('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),

  updateStatus: (id: string, status: string) =>
    request(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),

  updatePayment: (id: string, paymentStatus: string) =>
    request(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify({ paymentStatus }) }),

  reschedule: (id: string, newDate: string) =>
    request(`/api/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ rescheduleDate: newDate }),
    }),

  delete: (id: string) => request(`/api/bookings/${id}`, { method: 'DELETE' }),
};

// ─── REVIEWS ────────────────────────────────────────────────

export const reviewsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/reviews${qs}`);
  },

  get: (id: string) => request(`/api/reviews/${id}`),

  create: (data: {
    tourId: string;
    rating: number;
    title?: string;
    comment?: string;
    language?: string;
    photos?: string[];
    categoryRatings?: Partial<
      Record<'QUALITY' | 'VALUE' | 'GUIDE' | 'MEETING_POINT' | 'ITINERARY' | 'DIFFICULTY', number>
    >;
  }) => request('/api/reviews', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request(`/api/reviews/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) => request(`/api/reviews/${id}`, { method: 'DELETE' }),
};

// ─── POSTS ──────────────────────────────────────────────────

export const postsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/posts${qs}`);
  },

  get: (slug: string) => request(`/api/posts/${encodeURIComponent(slug)}`),

  create: (data: Record<string, unknown>) =>
    request('/api/posts', { method: 'POST', body: JSON.stringify(data) }),

  update: (slug: string, data: Record<string, unknown>) =>
    request(`/api/posts/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (slug: string) => request(`/api/posts/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
};

// ─── WISHLIST ───────────────────────────────────────────────

export const wishlistApi = {
  list: () => request('/api/wishlist'),

  toggle: (tourId: string) =>
    request('/api/wishlist', { method: 'POST', body: JSON.stringify({ tourId }) }),
};

// ─── CART (DB-BACKED) ───────────────────────────────────────

export const cartApi = {
  list: () => request('/api/cart'),

  add: (data: {
    tourId: string;
    adultCount?: number;
    childCount?: number;
    infantCount?: number;
    date?: string;
    time?: string;
    language?: string;
    option?: { id?: string; label: string } | null;
    addons?: string[];
    bookingAnswers?: Record<string, string>;
  }) => request('/api/cart', { method: 'POST', body: JSON.stringify(data) }),

  remove: (id: string) => request(`/api/cart?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  update: (id: string, data: { adultCount?: number; childCount?: number }) =>
    request('/api/cart', { method: 'PUT', body: JSON.stringify({ id, ...data }) }),

  clear: () => request('/api/cart?all=true', { method: 'DELETE' }),

  merge: (
    items: Array<{
      tourId: string;
      adultCount?: number;
      childCount?: number;
      infantCount?: number;
      date?: string;
      time?: string;
      language?: string;
      option?: { id?: string; label: string } | null;
      addons?: string[];
      bookingAnswers?: Record<string, string>;
    }>
  ) => request('/api/cart/merge', { method: 'POST', body: JSON.stringify({ items }) }),
};

// ─── CATEGORIES & LOCATIONS ─────────────────────────────────

export const categoriesApi = {
  list: () => request('/api/categories'),
  create: (data: { name: string; slug?: string; description?: string }) =>
    request('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: { name?: string; slug?: string; description?: string }) =>
    request(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) => request(`/api/categories/${id}`, { method: 'DELETE' }),
};

export const locationsApi = {
  list: () => request('/api/locations'),
  create: (data: { name: string; slug?: string; image?: string; country?: string }) =>
    request('/api/locations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: { name?: string; slug?: string; image?: string; country?: string }) =>
    request(`/api/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => request(`/api/locations/${id}`, { method: 'DELETE' }),
};

export const destinationsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/destinations${qs}`);
  },
  create: (data: Record<string, unknown>) =>
    request('/api/destinations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    request(`/api/destinations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => request(`/api/destinations/${id}`, { method: 'DELETE' }),
};

// ─── GALLERY ────────────────────────────────────────────────

export const galleryApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/gallery${qs}`);
  },

  create: (data: {
    url: string;
    alt?: string;
    category?: string;
    orderIndex?: number;
    author?: string;
  }) => request('/api/gallery', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request(`/api/gallery/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) => request(`/api/gallery/${id}`, { method: 'DELETE' }),
};

// ─── NEWSLETTER ─────────────────────────────────────────────

export const newsletterApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/newsletter${qs}`);
  },

  subscribe: (email: string) =>
    request('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) }),

  unsubscribe: (email: string) =>
    request(`/api/newsletter?email=${encodeURIComponent(email)}`, { method: 'DELETE' }),
};

// ─── CONTACT ────────────────────────────────────────────────

export const contactApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/contact${qs}`);
  },

  send: (data: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    captchaToken?: string;
  }) => request('/api/contact', { method: 'POST', body: JSON.stringify(data) }),

  markRead: (id: string, isRead = true) =>
    request(`/api/contact/${id}`, { method: 'PUT', body: JSON.stringify({ isRead }) }),

  delete: (id: string) => request(`/api/contact/${id}`, { method: 'DELETE' }),
};

// ─── ADMIN ──────────────────────────────────────────────────

export const adminApi = {
  stats: () => request('/api/admin/stats'),

  users: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/api/admin/users${qs}`);
  },

  updateUserRole: (id: string, role: string) =>
    request(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify({ role }) }),

  getSettings: () => request<{ settings: Record<string, string> }>('/api/admin/settings'),

  updateSettings: (data: Record<string, string>) =>
    request<{ settings: Record<string, string> }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

// ─── IMAGES ─────────────────────────────────────────────────

export const imagesApi = {
  list: (params?: { category?: string; limit?: number; offset?: number }) => {
    const qs = params
      ? '?' +
        new URLSearchParams(
          Object.fromEntries(
            Object.entries(params)
              .filter(([, v]) => v !== undefined)
              .map(([k, v]) => [k, String(v)])
          )
        ).toString()
      : '';
    return request<{
      images: {
        id: string;
        url: string;
        alt: string | null;
        category: string | null;
        orderIndex: number;
      }[];
      total: number;
    }>(`/api/images${qs}`);
  },
  byTour: (tourId: string) =>
    request<{
      media: {
        id: string;
        tourId: string;
        url: string;
        type: string;
        isFeatured: boolean;
        orderIndex: number;
      }[];
    }>(`/api/images/tour/${tourId}`),
};

// ─── UPLOAD ─────────────────────────────────────────────────

export const uploadApi = {
  /** Upload an image file, returns { url, filename } */
  upload: async (file: File): Promise<{ url: string; filename: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const csrfToken = getCsrfToken();
    const res = await fetch('/api/upload', {
      method: 'POST',
      credentials: 'include',
      body: formData,
      headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
    });
    const data = await res.json();
    if (!res.ok) throw new ApiError(data.error || 'Upload failed', res.status, data);
    return data;
  },

  /** Delete an uploaded file when a follow-up DB operation fails */
  delete: async (filename: string): Promise<void> => {
    const csrfToken = getCsrfToken();
    const res = await fetch(`/api/upload/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
    });
    const data = await res.json();
    if (!res.ok) throw new ApiError(data.error || 'Delete failed', res.status, data);
  },
};
