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
  image?: string | null;
  orderIndex?: number;
  tourCount?: string | number | null;
  langKey?: string | null;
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
  title?: string;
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

export interface AdminUsersResponse {
  degraded?: boolean;
  degradedReason?: string;
  degradedMessage?: string;
  users: Array<{
    id: string;
    name: string | null;
    email: string | null;
    role: string;
    phone?: string | null;
    image?: string | null;
    isGuest?: boolean;
    referralCode?: string | null;
    createdAt?: string;
    userLoyalty?: {
      totalPoints?: number;
      currentTier?: string;
      bookingCount?: number;
      totalSpent?: number;
    } | null;
    _count?: {
      bookings?: number;
      reviews?: number;
      notifications?: number;
      referrals?: number;
      purchasedGiftCards?: number;
      redeemedGiftCards?: number;
    };
  }>;
  pagination?: ApiPagination;
}

export interface AdminRoleRecord {
  role: string;
  label: string;
  description: string;
  capabilities: string[];
  memberCount: number;
  members: Array<{
    id: string;
    name: string | null;
    email: string | null;
    createdAt?: string;
  }>;
}

export interface AdminRolesResponse {
  roles: AdminRoleRecord[];
  totalStaff?: number;
  adminAccessRoleCount?: number;
  assignedRoleCount?: number;
  recentAssignments?: AdminAuditLog[];
}

export interface AdminStatsResponse {
  degraded?: boolean;
  degradedReason?: string;
  degradedMessage?: string;
  users?: number | { total?: number };
  tours?: number | { total?: number; active?: number; draft?: number };
  bookings?: {
    total?: number;
    pending?: number;
    today?: number;
    lastWeek?: number;
    lastThirtyDays?: number;
  };
  revenue?: number;
  reviews?: {
    total?: number;
    pending?: number;
  };
  posts?: number | { total?: number; published?: number; draft?: number };
  subscribers?: number | { total?: number; growthLastThirtyDays?: number };
  unreadMessages?: number;
  monthlyRevenue?: Array<{ month: string; revenue: number }>;
  dailyBookings?: Array<{ date: string; count: number }>;
  attentionQueue?: {
    pendingBookings?: number;
    unreadMessages?: number;
    pendingReviews?: number;
    failedPaymentCount?: number;
    refundQueueCount?: number;
    suspiciousPayments?: number;
    toursMissingMedia?: number;
    toursMissingSlug?: number;
    toursMissingHighlights?: number;
    draftPostsNeedingAttention?: number;
  };
  qualityChecks?: {
    toursMissingMedia?: number;
    toursMissingSlug?: number;
    toursMissingHighlights?: number;
  };
  bookingSourceDistribution?: Array<{ channel: string; count: number }>;
  topBookedTours?: Array<{ tourId: string; title: string; count: number }>;
  topRevenueTours?: Array<{ tourId: string; title: string; revenue: number }>;
  topWishlistedTours?: Array<{ tourId: string; title: string; count: number }>;
  recentlyEditedContent?: {
    tours?: Array<{ id: string; title: string; updatedAt: string; status?: string | null }>;
    posts?: Array<{
      id: string;
      title: string;
      slug?: string | null;
      updatedAt: string;
      status?: string | null;
    }>;
  };
  conversionFunnel?: Array<{
    label: string;
    count: number;
    conversionRate?: number | null;
  }>;
  emailQueue?: {
    pending?: number;
    failed?: number;
    scheduledNext24Hours?: number;
  };
  externalReviews?: {
    total?: number;
    recentSyncCount?: number;
    sources?: Array<{ source: string; count: number }>;
  };
}

export interface AdminTourRecord extends ApiTour {
  category?: ApiCategory | null;
  location?: ApiLocation | null;
  _count?: {
    bookings?: number;
    reviews?: number;
    wishlist?: number;
    tourOptions?: number;
  };
  completeness?: {
    score: number;
    issues: string[];
  };
}

export interface AdminToursResponse {
  tours: AdminTourRecord[];
  pagination?: ApiPagination;
}

export interface AdminCatalogVersionRecord {
  id: string;
  entityType: string;
  entityId: string;
  parentEntityType?: string | null;
  parentEntityId?: string | null;
  versionNumber: number;
  status: string;
  snapshot: Record<string, unknown>;
  diffSummary?: Record<string, unknown> | null;
  changeNote?: string | null;
  createdById?: string | null;
  createdByEmail?: string | null;
  publishedAt?: string | null;
  scheduledFor?: string | null;
  rolledBackFromVersion?: string | null;
  createdAt: string;
}

export interface AdminCatalogVersionsResponse {
  versions: AdminCatalogVersionRecord[];
  latestVersion?: AdminCatalogVersionRecord | null;
}

export interface AdminHomepageHeroConfig {
  title: string;
  subtitle: string;
  imageMode: 'category' | 'custom' | 'video';
  galleryCategory: string;
  imageUrls: string[];
  videoUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  previewState?: 'draft' | 'live';
}

export interface AdminHomepageSimilarExperienceOverride {
  tourId: string;
  includeTourIds: string[];
  excludeTourIds: string[];
}

export interface AdminHomepageSimilarExperienceRules {
  strategy: 'balanced' | 'similarity-first' | 'cross-sell';
  fallbackMode: 'top-rated' | 'most-booked' | 'manual';
  maxItems: number;
  minimumRating: number;
  priceTolerancePct: number;
  requireSameCity: boolean;
  requireSharedCategory: boolean;
  manualTourIds: string[];
  overrides: AdminHomepageSimilarExperienceOverride[];
}

export interface AdminHomepageSnapshot {
  hero: AdminHomepageHeroConfig;
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
  similarExperienceRules?: AdminHomepageSimilarExperienceRules | null;
}

export interface AdminHomepageDocument {
  hero: AdminHomepageHeroConfig;
  featuredTours: Array<
    Pick<
      ApiTour,
      'id' | 'title' | 'slug' | 'mainImage' | 'price' | 'rating' | 'reviewCount' | 'status'
    > & {
      category?: { id: string; name: string } | null;
      location?: { id: string; name: string } | null;
    }
  >;
  featuredReviews: Array<
    ApiReview & {
      user?: { id?: string; name?: string | null };
      tour?: { id?: string; title?: string; slug?: string };
      sourceLabel?: string | null;
      ratings?: Array<{
        category?: string;
        score?: number;
      }>;
    }
  >;
  destinations: Array<ApiDestination & { isVisible?: boolean }>;
  insights?: {
    featuredTourCount?: number;
    featuredReviewCount?: number;
    destinationCount?: number;
    visibleDestinationCount?: number;
  };
}

export interface AdminHomepageVersionRecord {
  id: string;
  versionNumber: number;
  status: string;
  publishedAt: string;
  createdAt: string;
  createdById?: string | null;
  createdByEmail?: string | null;
  rolledBackFromVersion?: string | null;
  changeSummary?: Record<string, unknown> | null;
}

export interface AdminHomepageResponse extends AdminHomepageDocument {
  live?: AdminHomepageDocument;
  draft?: AdminHomepageDocument;
  liveSnapshot?: AdminHomepageSnapshot;
  draftSnapshot?: AdminHomepageSnapshot;
  versions?: AdminHomepageVersionRecord[];
  previewUrls?: {
    live: string;
    draft: string;
  };
}

export interface AdminJobRunRecord {
  id: string;
  jobKey: string;
  jobLabel: string;
  status: string;
  sourceEndpoint?: string | null;
  startedById?: string | null;
  startedByEmail?: string | null;
  startedAt: string;
  completedAt?: string | null;
  recordsTouched?: number | null;
  failureReason?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminJobsResponse {
  runs: AdminJobRunRecord[];
  latestByJobKey?: Record<string, AdminJobRunRecord | null>;
  counts?: {
    total?: number;
    running?: number;
    failed?: number;
    completed?: number;
  };
}

export interface AdminFeatureFlagStat {
  variant: string;
  total: number;
  conversions: number;
  conversionRate: number;
}

export interface AdminFeatureFlagRecord {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  variants: string[];
  allocation: Record<string, number>;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  targetAudience?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  stats?: AdminFeatureFlagStat[];
}

export interface AdminFeatureFlagsResponse {
  flags: AdminFeatureFlagRecord[];
  counts?: {
    total?: number;
    active?: number;
    scheduled?: number;
    expired?: number;
  };
}

export interface AdminSettingsResponse {
  settings: Record<string, string>;
  descriptors?: Record<
    string,
    {
      label?: string;
      isPublic?: boolean;
      source?: 'database' | 'environment';
      masked?: boolean;
      envVar?: string | null;
      description?: string;
      updatedAt?: string;
    }
  >;
  history?: AdminAuditLog[];
}

export interface AdminAuditLog {
  id: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  ip?: string | null;
  requestId?: string | null;
  sourceTag?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt?: string;
}

export interface AdminAuditLogsResponse {
  data: AdminAuditLog[];
  pagination?: ApiPagination;
}

export interface AdminBookingRefund {
  id: string;
  amount?: number;
  reason?: string | null;
  status?: string;
  createdAt?: string;
  processedAt?: string | null;
  processedBy?: string | null;
}

export interface AdminBookingCommunication {
  id: string;
  template?: string;
  status?: string;
  scheduledFor?: string;
  sentAt?: string | null;
  failureReason?: string | null;
}

export interface AdminBookingFraudEvent {
  id: string;
  action?: string;
  riskScore?: number;
  reasons?: string[];
  blocked?: boolean;
  createdAt?: string;
}

export interface AdminBookingRecord extends ApiBooking {
  sourceChannel?: string;
  refundCount?: number;
  fraudEventCount?: number;
  communicationCount?: number;
  isRisky?: boolean;
  refunds?: AdminBookingRefund[];
  communications?: AdminBookingCommunication[];
  fraudEvents?: AdminBookingFraudEvent[];
}

export interface AdminBookingsResponse {
  bookings: AdminBookingRecord[];
  pagination?: ApiPagination;
  counts?: {
    total?: number;
    pending?: number;
    paid?: number;
    cancelled?: number;
    refunded?: number;
    today?: number;
    tomorrow?: number;
    failedPayments?: number;
  };
}

export interface AdminReviewRecord extends ApiReview {
  moderationState?: 'approved' | 'pending' | 'rejected' | 'hidden';
}

export interface AdminReviewsResponse {
  reviews: AdminReviewRecord[];
  pagination?: ApiPagination;
  counts?: {
    total?: number;
    pending?: number;
    approved?: number;
    rejected?: number;
    hidden?: number;
    verified?: number;
    lowScore?: number;
  };
}

export interface AdminMessagesResponse {
  messages: ApiContactMessage[];
  pagination?: ApiPagination;
  counts?: {
    all?: number;
    unread?: number;
    replied?: number;
    flagged?: number;
  };
}

export interface AdminNewsletterResponse {
  subscribers: NewsletterSubscriber[];
  pagination?: ApiPagination;
  counts?: {
    total?: number;
    recent30Days?: number;
    suppressed?: number;
  };
  topDomains?: Array<{ domain: string; count: number }>;
}

export interface AdminProcessEmailsResponse {
  scheduled: {
    processed?: number;
    failed?: number;
  };
  abandoned: {
    sent?: number;
    skipped?: number;
    failed?: number;
  };
}

export interface AdminProcessCatalogReleasesResponse {
  scanned: number;
  published: number;
  failed: number;
  executedAt: string;
  results: Array<{
    versionId: string;
    tourId: string;
    status: 'published' | 'failed';
    error?: string;
  }>;
  jobRun?: {
    id: string;
    status: string;
    recordsTouched?: number | null;
    startedAt?: string;
    completedAt?: string | null;
  };
}

export interface AdminSyncExternalReviewsResponse extends ApiMessageResponse {
  total?: number;
  recentSyncCount?: number;
  sources?: Array<{ source: string; count: number }>;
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

  create: (data: Record<string, unknown>) =>
    request<TourMutationResponse>('/api/admin/tours', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Record<string, unknown>) =>
    request<TourMutationResponse>(`/api/admin/tours/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    request<ApiMessageResponse>(`/api/admin/tours/${id}`, { method: 'DELETE' }),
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

  updatePayment: (id: string, paymentStatus: string) =>
    request<BookingMutationResponse>(`/api/bookings/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ paymentStatus }),
    }),

  resendAdminEmail: (id: string) =>
    request<ApiMessageResponse>(`/api/admin/bookings/${id}/resend-email`, {
      method: 'POST',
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
    title: string;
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

  create: (data: Record<string, unknown>) =>
    request<PostMutationResponse>('/api/posts', { method: 'POST', body: JSON.stringify(data) }),

  update: (slug: string, data: Record<string, unknown>) =>
    request<PostMutationResponse>(`/api/posts/${encodeURIComponent(slug)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (slug: string) =>
    request<ApiMessageResponse>(`/api/posts/${encodeURIComponent(slug)}`, { method: 'DELETE' }),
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
  create: (data: { name: string; slug?: string; color?: string | null; description?: string }) =>
    request<ApiCategory>('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
  update: (
    id: string,
    data: { name?: string; slug?: string; color?: string | null; description?: string }
  ) =>
    request<ApiCategory>(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<ApiMessageResponse>(`/api/categories/${id}`, { method: 'DELETE' }),
};

export const locationsApi = {
  list: () => request<LocationsListResponse>('/api/locations'),
  create: (data: {
    name: string;
    slug?: string;
    image?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
  }) => request<ApiLocation>('/api/locations', { method: 'POST', body: JSON.stringify(data) }),
  update: (
    id: string,
    data: {
      name?: string;
      slug?: string;
      image?: string;
      country?: string;
      latitude?: number | null;
      longitude?: number | null;
      timezone?: string | null;
    }
  ) => request<ApiLocation>(`/api/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => request<ApiMessageResponse>(`/api/locations/${id}`, { method: 'DELETE' }),
};

export const destinationsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<DestinationsListResponse>(`/api/destinations${qs}`);
  },
  create: (data: Record<string, unknown>) =>
    request<ApiDestination>('/api/destinations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    request<ApiDestination>(`/api/destinations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    request<ApiMessageResponse>(`/api/destinations/${id}`, { method: 'DELETE' }),
};

// ─── GALLERY ────────────────────────────────────────────────

export const galleryApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<GalleryListResponse>(`/api/gallery${qs}`);
  },

  create: (data: {
    url: string;
    mediaType?: 'IMAGE' | 'VIDEO' | 'YOUTUBE_LINK';
    alt?: string;
    category?: string;
    orderIndex?: number;
    author?: string;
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
  }) => request<ApiGalleryImage>('/api/gallery', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request<ApiGalleryImage>(`/api/gallery/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string, options?: { force?: boolean; hard?: boolean }) => {
    const params = new URLSearchParams();
    if (options?.force) {
      params.set('force', '1');
    }
    if (options?.hard) {
      params.set('hard', '1');
    }
    const qs = params.size > 0 ? `?${params.toString()}` : '';
    return request<ApiMessageResponse>(`/api/gallery/${id}${qs}`, { method: 'DELETE' });
  },
};

// ─── NEWSLETTER ─────────────────────────────────────────────

export const newsletterApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<NewsletterListResponse>(`/api/newsletter${qs}`);
  },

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
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<ContactListResponse>(`/api/contact${qs}`);
  },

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

  markRead: (id: string, isRead = true) =>
    request<ApiContactMessage>(`/api/contact/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ isRead }),
    }),

  delete: (id: string) => request<ApiMessageResponse>(`/api/contact/${id}`, { method: 'DELETE' }),
};

// ─── ADMIN ──────────────────────────────────────────────────

export const adminApi = {
  stats: () => request<AdminStatsResponse>('/api/admin/stats'),

  jobs: () => request<AdminJobsResponse>('/api/admin/jobs'),

  roles: () => request<AdminRolesResponse>('/api/admin/roles'),

  syncRates: () => request<ApiMessageResponse>('/api/admin/sync-rates', { method: 'POST' }),

  processEmails: () =>
    request<AdminProcessEmailsResponse>('/api/admin/process-emails', { method: 'POST' }),

  processCatalogReleases: () =>
    request<AdminProcessCatalogReleasesResponse>('/api/admin/process-catalog-releases', {
      method: 'POST',
    }),

  syncExternalReviews: () =>
    request<AdminSyncExternalReviewsResponse>('/api/admin/sync-external-reviews', {
      method: 'POST',
    }),

  tours: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminToursResponse>(`/api/admin/tours${qs}`);
  },

  tourVersions: (id: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminCatalogVersionsResponse>(`/api/admin/tours/${id}/versions${qs}`);
  },

  releaseTour: (
    id: string,
    data: {
      action: 'submit' | 'approve' | 'schedule' | 'publish';
      changeNote?: string | null;
      scheduledFor?: string | null;
    }
  ) =>
    request<{
      message: string;
      action: 'submit' | 'approve' | 'schedule' | 'publish';
      tour: ApiTour;
      version: AdminCatalogVersionRecord;
    }>(`/api/admin/tours/${id}/release`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  posts: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<PostsListResponse>(`/api/admin/posts${qs}`);
  },

  bookings: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminBookingsResponse>(`/api/admin/bookings${qs}`);
  },

  reviews: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminReviewsResponse>(`/api/admin/reviews${qs}`);
  },

  messages: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminMessagesResponse>(`/api/admin/messages${qs}`);
  },

  updateMessages: (data: Record<string, unknown>) =>
    request<ApiMessageResponse>('/api/admin/messages', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  newsletter: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminNewsletterResponse>(`/api/admin/newsletter${qs}`);
  },

  updateNewsletter: (data: Record<string, unknown>) =>
    request<ApiMessageResponse>('/api/admin/newsletter', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  users: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminUsersResponse>(`/api/admin/users${qs}`);
  },

  featureFlags: () => request<AdminFeatureFlagsResponse>('/api/admin/feature-flags'),

  createFeatureFlag: (data: {
    key: string;
    name: string;
    description?: string | null;
    variants: string[];
    allocation: Record<string, number>;
    isActive?: boolean;
    startDate?: string | null;
    endDate?: string | null;
    targetAudience?: Record<string, unknown> | null;
  }) =>
    request<AdminFeatureFlagRecord>('/api/admin/feature-flags', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateFeatureFlag: (
    id: string,
    data: Partial<{
      key: string;
      name: string;
      description?: string | null;
      variants: string[];
      allocation: Record<string, number>;
      isActive: boolean;
      startDate?: string | null;
      endDate?: string | null;
      targetAudience?: Record<string, unknown> | null;
    }>
  ) =>
    request<AdminFeatureFlagRecord>(`/api/admin/feature-flags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteFeatureFlag: (id: string) =>
    request<ApiMessageResponse>(`/api/admin/feature-flags/${id}`, {
      method: 'DELETE',
    }),

  updateUserRole: (id: string, role: string) =>
    request<AdminUsersResponse['users'][number]>(`/api/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),

  getSettings: () => request<AdminSettingsResponse>('/api/admin/settings'),

  homepage: () => request<AdminHomepageResponse>('/api/admin/homepage'),

  auditLogs: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<AdminAuditLogsResponse>(`/api/admin/audit-logs${qs}`);
  },

  updateSettings: (data: Record<string, string>) =>
    request<AdminSettingsResponse>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updateHomepage: (data: {
    hero?: Partial<AdminHomepageHeroConfig>;
    featuredTourIds?: string[];
    featuredReviewIds?: string[];
    destinationOrderIds?: string[];
    visibleDestinationIds?: string[];
    similarExperienceRules?: AdminHomepageSimilarExperienceRules | null;
  }) =>
    request<AdminHomepageResponse>('/api/admin/homepage', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  publishHomepage: () =>
    request<{
      message: string;
      version: AdminHomepageVersionRecord;
      homepage: AdminHomepageResponse;
    }>('/api/admin/homepage/publish', {
      method: 'POST',
    }),

  rollbackHomepage: (versionId: string) =>
    request<{
      message: string;
      version: AdminHomepageVersionRecord;
      homepage: AdminHomepageResponse;
    }>('/api/admin/homepage/rollback', {
      method: 'POST',
      body: JSON.stringify({ versionId }),
    }),

  homepagePreview: (state: 'draft' | 'live' = 'live') =>
    request<{ state: 'draft' | 'live'; homepage: AdminHomepageDocument }>(
      `/api/admin/homepage/preview?state=${state}`
    ),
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
