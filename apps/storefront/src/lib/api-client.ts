const BASE = '';

/** Read the csrf_token cookie value (set by middleware on every response) */
export function getCsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);
  return match?.[1] || undefined;
}

async function parseResponseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return res.json().catch(() => null);
  }

  const text = await res.text().catch(() => '');
  return text ? { error: text } : null;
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

  const data = await parseResponseBody(res);
  const requestId =
    res.headers.get('x-request-id') ||
    (data &&
    typeof data === 'object' &&
    'requestId' in data &&
    typeof (data as { requestId?: unknown }).requestId === 'string'
      ? (data as { requestId: string }).requestId
      : undefined);
  if (!res.ok) {
    // 401 on non-session-check endpoints → redirect to login
    if (res.status === 401 && typeof window !== 'undefined' && !url.includes('/api/auth/me')) {
      window.location.href = '/login?expired=1';
    }
    const message =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'Request failed';
    throw new ApiError(
      requestId ? `${message} (Ref: ${requestId})` : message,
      res.status,
      data,
      requestId
    );
  }
  return data as T;
}

export class ApiError extends Error {
  status: number;
  requestId?: string;
  data: unknown;
  constructor(message: string, status: number, data?: unknown, requestId?: string) {
    super(message);
    this.status = status;
    this.data = data;
    this.requestId = requestId;
  }
}

export interface ApiPagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  nextCursor?: string | null;
  hasMore?: boolean;
}

export interface ApiMessageResponse {
  message?: string;
}

export interface ApiAuthUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: string;
  referralCode?: string | null;
  emailVerified?: string | null;
  isGuest?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: ApiAuthUser;
  token?: string;
}

export type AuthMeResponse = { user: ApiAuthUser } | ApiAuthUser;

export interface ProfileResponse extends ApiAuthUser {
  stats?: {
    bookingCount: number;
    reviewCount: number;
    wishlistCount: number;
  };
}

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  image?: string | null;
  description?: string | null;
  isVisible?: boolean;
  orderIndex?: number;
  _count?: { tours: number };
}

export interface ApiLocation {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: { tours: number };
}

export type LocationsListResponse = ApiLocation[] | { locations: ApiLocation[] };

export interface ApiDestination {
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  image?: string | null;
  orderIndex?: number;
  tourCount?: string | number | null;
  langKey?: string | null;
  isActive?: boolean;
  isTop?: boolean;
  metadata?: Record<string, unknown> | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DestinationsListResponse {
  destinations: ApiDestination[];
  pagination?: ApiPagination;
}

export interface ApiTourRef {
  id: string;
  name?: string;
  slug?: string;
}

export interface ApiTourOption {
  id?: string | number;
  label?: string;
  title?: string;
  description?: string | null;
  price?: number;
  childPrice?: number;
  infantPrice?: number | null;
  originalPrice?: number | null;
  discountPct?: number | null;
  travelerTypePricing?: Array<Record<string, unknown>>;
  pricingDateBlocks?: Array<Record<string, unknown>>;
  addons?: Array<Record<string, unknown>>;
  requiredQuestions?: Array<Record<string, unknown>>;
  conditionalQuestions?: Array<Record<string, unknown>>;
  languages?: string[];
  timeSlots?: string[];
  summaryBullets?: string[];
  availabilityNote?: string | null;
  meetingOverride?: Record<string, unknown> | null;
  pricingTiers?: Array<Record<string, unknown>>;
  scheduleRules?: Record<string, unknown> | null;
  capacityRules?: Record<string, unknown> | null;
  policyOverrides?: Record<string, unknown> | null;
  optionContent?: Record<string, unknown> | null;
  pricingType?: string;
  isPopular?: boolean;
  isDefault?: boolean;
  greetingLang?: string | null;
  meetingPoint?: string | null;
  cancellationHrs?: number | null;
  reserveNowPay?: boolean;
  sortOrder?: number;
  status?: string;
}

export type ApiBookingQuestion = string | { question: string; required?: boolean };

export interface ApiTour {
  id: string;
  title: string;
  slug?: string | null;
  subtitle?: string | null;
  description?: string | null;
  fullDesc?: string | null;
  mainImage?: string | null;
  image?: string | null;
  gallery?: string[];
  price?: number;
  basePrice?: number;
  rating?: number;
  reviewCount?: number;
  reviews_count?: number;
  reviews?: ApiReview[];
  location?: ApiLocation | string | null;
  category?: ApiCategory | string | null;
  duration?: string | null;
  durationText?: string | null;
  pricingType?: string | null;
  adultPrice?: number | null;
  adultDiscount?: number | null;
  childPrice?: number | null;
  childDiscount?: number | null;
  infantPrice?: number | null;
  infantDiscount?: number | null;
  basePriceDiscount?: number | null;
  status?: string;
  isFeatured?: boolean;
  customTag?: string | null;
  otaPrice?: number | null;
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[];
  includes?: string[];
  excludes?: string[];
  itinerary?: Array<{ desc?: string; [key: string]: unknown }>;
  bookingQuestions?: ApiBookingQuestion[];
  addons?: Array<{ id?: string; label?: string; price?: number; perPerson?: boolean }>;
  options?: ApiTourOption[];
  tourOptions?: ApiTourOption[];
  videoUrl?: string | null;
  verticalVideo?: string | null;
  createdAt?: string;
  updatedAt?: string;
  meetingInfo?: {
    meetingType?: string;
    pickupDetails?: string;
    meetingPoints?: Array<{ address: string; instructions?: string; lat?: number; lng?: number }>;
  };
  guideInfo?: {
    hasGuides?: boolean;
    inPersonType?: string;
    supportedLangs?: Array<{
      language: string;
      inPerson?: boolean;
      audio?: boolean;
      written?: boolean;
    }>;
  };
}

export interface ToursListResponse {
  tours: ApiTour[];
  pagination?: ApiPagination;
}

export type TourGetResponse = { tour?: ApiTour } & Partial<ApiTour>;
export type TourMutationResponse = { tour?: ApiTour } & Partial<ApiTour>;

export interface ApiPostAuthor {
  id: string;
  name: string | null;
  image?: string | null;
}

export interface ApiPost {
  id: string;
  slug: string;
  title: string;
  status?: string;
  image?: string | null;
  date?: string | null;
  categories?: string[];
  metaDescription?: string | null;
  focusKeyphrase?: string | null;
  canonicalUrl?: string | null;
  ogImage?: string | null;
  seoScore?: string | null;
  readability?: string | null;
  createdAt?: string;
  updatedAt?: string;
  author?: ApiPostAuthor | string | null;
  content?: string;
  views?: number;
  outgoingLinks?: number;
  incomingLinks?: number;
}

export interface PostsListResponse {
  posts: ApiPost[];
  pagination?: ApiPagination;
}

export type PostGetResponse = { post?: ApiPost } & Partial<ApiPost>;
export type PostMutationResponse = { post?: ApiPost } & Partial<ApiPost>;

export interface ApiReview {
  id: string;
  tourId?: string;
  userId?: string;
  overallRating?: number;
  rating?: number;
  comment?: string;
  content?: string;
  status?: string;
  verified?: boolean;
  createdAt?: string;
  user?: {
    id?: string;
    name?: string | null;
    image?: string | null;
  };
  tour?: {
    id?: string;
    title?: string;
    slug?: string;
    mainImage?: string | null;
  };
  photos?: Array<{ url?: string } | string>;
  images?: string[];
  categoryRatings?: Record<string, number>;
  adminReply?: string | null;
  adminName?: string | null;
  adminReplyDate?: string | null;
  isFeatured?: boolean;
  sourceLabel?: string | null;
  moderationState?: string | null;
  photoCount?: number;
}

export interface ReviewsListResponse {
  reviews: ApiReview[];
  pagination?: ApiPagination;
}

export interface ApiCartTour {
  id: string;
  title: string;
  slug?: string | null;
  price: number;
  mainImage?: string | null;
  pricingType?: string | null;
  adultPrice?: number | null;
  adultDiscount?: number | null;
  childPrice?: number | null;
  childDiscount?: number | null;
  infantPrice?: number | null;
  infantDiscount?: number | null;
  basePriceDiscount?: number | null;
  durationText?: string | null;
  currency?: string | null;
}

export interface ApiCartOption {
  id?: string;
  label: string;
  pricingType?: string;
  price?: number;
  childPrice?: number | null;
  infantPrice?: number | null;
  discountPct?: number | null;
}

export interface ApiCartItem {
  id: string;
  userId?: string;
  tourId: string;
  tour?: ApiCartTour;
  adultCount: number;
  childCount: number;
  infantCount?: number;
  date?: string | null;
  time?: string | null;
  language?: string | null;
  option?: ApiCartOption | null;
  addons?: string[];
  bookingAnswers?: Record<string, string>;
}

export interface CartListResponse {
  items: ApiCartItem[];
}

export interface CartItemResponse {
  item: ApiCartItem;
}

export interface ApiWishlistItem {
  id?: string;
  tourId: string;
  tour?: ApiTour;
}

export type WishlistListResponse = ApiWishlistItem[] | { wishlist: ApiWishlistItem[] };

export interface WishlistToggleResponse extends ApiMessageResponse {
  added: boolean;
}

export interface ApiBooking {
  id: string;
  tourId: string;
  userId?: string;
  tour?: ApiTour;
  user?: {
    id: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    isGuest?: boolean;
  };
  adultCount: number;
  childCount: number;
  infantCount?: number;
  subtotalPrice?: number;
  promoCode?: string | null;
  promoDiscount?: number;
  taxAmount?: number;
  totalPrice: number;
  bookingDate?: string | null;
  bookingTime?: string | null;
  bookingLanguage?: string | null;
  bookingOption?: { id?: string; label: string } | null;
  bookingAddons?: string[];
  bookingAnswers?: Record<string, string>;
  status: string;
  paymentStatus?: string | null;
  createdAt: string;
}

export interface BookingsListResponse {
  bookings: ApiBooking[];
  pagination?: ApiPagination;
}

export interface BookingQuoteResponse {
  subtotal: number;
  promoDiscount: number;
  tax: number;
  total: number;
}

export interface BookingCreateResponse {
  bookings: ApiBooking[];
  quote: BookingQuoteResponse;
}

export type BookingMutationResponse =
  | ApiBooking
  | {
      booking?: { id: string; status: string };
      refund?: {
        eligiblePercent?: number;
        eligibleAmount?: number;
        note?: string;
      };
    };

export interface ApiGalleryImage {
  id: string;
  url: string;
  mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
  alt?: string | null;
  category?: string | null;
  orderIndex?: number;
  author?: string | null;
  width?: number | null;
  height?: number | null;
  fileSize?: number | null;
  mimeType?: string | null;
  uploadSource?: string | null;
  aspectRatio?: number | null;
  aspectLabel?: string | null;
  dominantOrientation?: string | null;
  contentHash?: string | null;
  perceptualHash?: string | null;
  automation?: Record<string, unknown> | null;
  usage?: string[];
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryListResponse {
  images: ApiGalleryImage[];
  pagination?: ApiPagination;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  state?: 'subscribed' | 'suppressed';
  source?: string | null;
  segment?: string | null;
  domain?: string;
}

export interface NewsletterListResponse {
  subscribers: NewsletterSubscriber[];
  pagination?: ApiPagination;
}

export interface ApiContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  category?: string | null;
  status?: string | null;
  source?: string | null;
  flagged?: boolean;
  replied?: boolean;
  assignedTo?: string | null;
  tags?: string[];
  createdAt: string;
}

export interface ContactListResponse {
  messages: ApiContactMessage[];
  pagination?: ApiPagination;
}

export interface ContactSendResponse extends ApiMessageResponse {
  id: string;
}

export interface ApiNotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  icon?: string | null;
  bookingId?: string | null;
  tourId?: string | null;
  actionUrl?: string | null;
  read: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationsListResponse {
  notifications: ApiNotificationRecord[];
  total: number;
  unreadCount: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  uptime: number;
  database: 'connected' | 'disconnected';
  dbLatencyMs?: number;
  timestamp: string;
}

// ─── AUTH ────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string, captchaToken?: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, captchaToken }),
    }),

  logout: () => request<ApiMessageResponse>('/api/auth/logout', { method: 'POST' }),

  me: () => request<AuthMeResponse>('/api/auth/me'),
};

// ─── PROFILE ────────────────────────────────────────────────

export const profileApi = {
  get: () => request<ProfileResponse>('/api/profile'),

  update: (data: {
    name?: string;
    email?: string;
    phone?: string | null;
    address?: string | null;
    image?: string | null;
  }) => request<ProfileResponse>('/api/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

// ─── TOURS ──────────────────────────────────────────────────

export const toursApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<ToursListResponse>(`/api/tours${qs}`);
  },

  get: (idOrSlug: string) => request<TourGetResponse>(`/api/tours/${encodeURIComponent(idOrSlug)}`),
};

// ─── BOOKINGS ───────────────────────────────────────────────

export const bookingsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<BookingsListResponse>(`/api/bookings${qs}`);
  },

  get: (id: string) => request<ApiBooking>(`/api/bookings/${id}`),

  create: (data: {
    cartItems: Array<{
      cartId?: string;
      tourId: string;
      date?: string | null;
      time?: string | null;
      language?: string | null;
      option?: ApiCartOption | null;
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
  }) =>
    request<BookingCreateResponse>('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),

  updateStatus: (id: string, status: string) =>
    request<BookingMutationResponse>(`/api/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  reschedule: (id: string, newDate: string) =>
    request<BookingMutationResponse>(`/api/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ rescheduleDate: newDate }),
    }),

  delete: (id: string) => request<ApiMessageResponse>(`/api/bookings/${id}`, { method: 'DELETE' }),
};

// ─── REVIEWS ────────────────────────────────────────────────

export const reviewsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<ReviewsListResponse>(`/api/reviews${qs}`);
  },

  get: (id: string) => request<ApiReview>(`/api/reviews/${id}`),

  create: (data: {
    tourId: string;
    content: string;
    ratings: Record<
      'QUALITY' | 'VALUE' | 'GUIDE' | 'MEETING_POINT' | 'ITINERARY' | 'DIFFICULTY',
      number
    >;
    bookingId?: string | null;
    language?: string;
  }) => request<ApiReview>('/api/reviews', { method: 'POST', body: JSON.stringify(data) }),

  uploadPhotos: async (reviewId: string, files: File[]): Promise<void> => {
    if (!files.length) return;
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const csrfToken = getCsrfToken();
    const res = await fetch(`${BASE}/api/reviews/${reviewId}/photos`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
      headers: csrfToken ? { 'x-csrf-token': csrfToken } : {},
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(
        (errData as { error?: string }).error || 'Photo upload failed',
        res.status
      );
    }
  },

  update: (id: string, data: Record<string, unknown>) =>
    request<ApiReview>(`/api/reviews/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) => request<ApiMessageResponse>(`/api/reviews/${id}`, { method: 'DELETE' }),
};

// ─── POSTS ──────────────────────────────────────────────────

export const postsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<PostsListResponse>(`/api/posts${qs}`);
  },

  get: (slug: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<PostGetResponse>(`/api/posts/${encodeURIComponent(slug)}${qs}`);
  },
};

// ─── WISHLIST ───────────────────────────────────────────────

export const wishlistApi = {
  list: () => request<WishlistListResponse>('/api/wishlist'),

  toggle: (tourId: string) =>
    request<WishlistToggleResponse>('/api/wishlist', {
      method: 'POST',
      body: JSON.stringify({ tourId }),
    }),
};

// ─── CART (DB-BACKED) ───────────────────────────────────────

export const cartApi = {
  list: () => request<CartListResponse>('/api/cart'),

  add: (data: {
    tourId: string;
    adultCount?: number;
    childCount?: number;
    infantCount?: number;
    hours?: number;
    pricingType?: string;
    date?: string;
    time?: string;
    language?: string;
    option?: ApiCartOption | null;
    addons?: string[];
    bookingAnswers?: Record<string, string>;
  }) => request<CartItemResponse>('/api/cart', { method: 'POST', body: JSON.stringify(data) }),

  remove: (id: string) =>
    request<ApiMessageResponse>(`/api/cart?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  update: (id: string, data: { adultCount?: number; childCount?: number }) =>
    request<CartItemResponse>('/api/cart', {
      method: 'PUT',
      body: JSON.stringify({ id, ...data }),
    }),

  clear: () => request<ApiMessageResponse>('/api/cart?all=true', { method: 'DELETE' }),

  merge: (
    items: Array<{
      tourId: string;
      adultCount?: number;
      childCount?: number;
      infantCount?: number;
      hours?: number;
      pricingType?: string;
      date?: string;
      time?: string;
      language?: string;
      option?: ApiCartOption | null;
      addons?: string[];
      bookingAnswers?: Record<string, string>;
    }>
  ) =>
    request<CartListResponse>('/api/cart/merge', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
};

// ─── CATEGORIES & LOCATIONS ─────────────────────────────────

export const categoriesApi = {
  list: () => request<ApiCategory[]>('/api/categories'),
};

export const locationsApi = {
  list: () => request<LocationsListResponse>('/api/locations'),
};

export const destinationsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<DestinationsListResponse>(`/api/destinations${qs}`);
  },
};

// ─── GALLERY ────────────────────────────────────────────────

export const galleryApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<GalleryListResponse>(`/api/gallery${qs}`);
  },
};

// ─── NEWSLETTER ─────────────────────────────────────────────

export const newsletterApi = {
  subscribe: (email: string) =>
    request<ApiMessageResponse>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  unsubscribe: (email: string) =>
    request<ApiMessageResponse>(`/api/newsletter?email=${encodeURIComponent(email)}`, {
      method: 'DELETE',
    }),
};

// ─── CONTACT ────────────────────────────────────────────────

export const contactApi = {
  send: (data: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    captchaToken?: string;
  }) =>
    request<ContactSendResponse>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const notificationsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<NotificationsListResponse>(`/api/notifications${qs}`);
  },

  unreadCount: () => request<UnreadCountResponse>('/api/notifications/unread-count'),

  markRead: (id: string) =>
    request<ApiNotificationRecord>(`/api/notifications/${id}`, {
      method: 'PUT',
    }),

  delete: (id: string) =>
    request<ApiMessageResponse>(`/api/notifications/${id}`, {
      method: 'DELETE',
    }),

  clearRead: () =>
    request<{ deleted: number }>('/api/notifications', {
      method: 'DELETE',
    }),
};

export const systemApi = {
  async health() {
    let res: Response;

    try {
      res = await fetch(`${BASE}/api/health`, {
        credentials: 'include',
      });
    } catch {
      throw new ApiError('Network error â€” please check your connection', 0);
    }

    const data = (await res.json()) as HealthResponse;

    if (!res.ok && data.status !== 'degraded') {
      throw new ApiError('Health check failed', res.status, data);
    }

    return data;
  },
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
  /** Upload an image or video file, returns its storage metadata */
  upload: async (
    file: File
  ): Promise<{
    url: string;
    filename: string;
    mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
    width?: number;
    height?: number;
    fileSize?: number;
    mimeType?: string;
    uploadSource?: string;
    aspectRatio?: number | null;
    aspectLabel?: string | null;
    dominantOrientation?: string | null;
    contentHash?: string | null;
    perceptualHash?: string | null;
    automation?: Record<string, unknown> | null;
  }> => {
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
