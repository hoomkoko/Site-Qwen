function normalizeDate(value: Date | string | null | undefined) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value.slice(0, 10);
  }

  return value.toISOString().slice(0, 10);
}

function countStructuredBlocks(content: unknown) {
  if (Array.isArray(content)) {
    return content.length;
  }

  if (typeof content !== 'string') {
    return 0;
  }

  const trimmed = content.trim();
  if (!trimmed) {
    return 0;
  }

  if (!trimmed.startsWith('[')) {
    return 1;
  }

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function buildPostAuditSnapshot(post: {
  title: string;
  slug: string;
  status?: string | null;
  image?: string | null;
  date?: Date | string | null;
  categories?: string[];
  isCornerstone?: boolean | null;
  metaDescription?: string | null;
  focusKeyphrase?: string | null;
  canonicalUrl?: string | null;
  ogImage?: string | null;
  seoScore?: string | null;
  readability?: string | null;
  outgoingLinks?: number | null;
  incomingLinks?: number | null;
  content?: unknown;
}) {
  return {
    title: post.title,
    slug: post.slug,
    status: post.status || 'draft',
    image: post.image || null,
    date: normalizeDate(post.date),
    categories: post.categories ?? [],
    isCornerstone: Boolean(post.isCornerstone),
    metaDescription: post.metaDescription || '',
    focusKeyphrase: post.focusKeyphrase || '',
    canonicalUrl: post.canonicalUrl || '',
    ogImage: post.ogImage || '',
    seoScore: post.seoScore || '',
    readability: post.readability || '',
    outgoingLinks: post.outgoingLinks ?? 0,
    incomingLinks: post.incomingLinks ?? 0,
    contentBlocks: countStructuredBlocks(post.content),
  };
}

export function buildLocationAuditSnapshot(location: {
  name: string;
  slug: string;
  country?: string | null;
  image?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}) {
  return {
    name: location.name,
    slug: location.slug,
    country: location.country || '',
    image: location.image || '',
    latitude: location.latitude ?? null,
    longitude: location.longitude ?? null,
    timezone: location.timezone || '',
  };
}

export function buildDestinationAuditSnapshot(destination: {
  name: string;
  slug?: string | null;
  description?: string | null;
  image?: string | null;
  tourCount?: string | number | null;
  langKey?: string | null;
  isActive?: boolean | null;
  isTop?: boolean | null;
  metadata?: unknown;
  orderIndex?: number | null;
}) {
  return {
    name: destination.name,
    slug: destination.slug || '',
    description: destination.description || '',
    image: destination.image || '',
    tourCount: destination.tourCount ?? '',
    langKey: destination.langKey || '',
    isActive: destination.isActive ?? true,
    isTop: destination.isTop ?? true,
    metadata: destination.metadata ?? null,
    orderIndex: destination.orderIndex ?? 0,
  };
}
