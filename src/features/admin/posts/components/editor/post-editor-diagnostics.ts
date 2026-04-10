import type { ApiPost } from '@/lib/api-client';
import { slugifyPostTitle, type Block, type PostData } from './post-editor-config';

export type PostCheckStatus = 'good' | 'ok' | 'needs_improvement';

export type PostDiagnosticCheck = {
  label: string;
  status: PostCheckStatus;
  detail: string;
};

export type PostDiagnostics = {
  seoChecks: PostDiagnosticCheck[];
  readabilityChecks: PostDiagnosticCheck[];
  publishErrors: string[];
  publishWarnings: string[];
  seoScore: PostCheckStatus;
  readabilityScore: PostCheckStatus;
  wordCount: number;
  estimatedReadingMinutes: number;
  blockWarnings: string[];
};

type EditorPostSource = Partial<ApiPost> &
  Record<string, unknown> & {
    author?: { name?: string | null } | string | null;
  };

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function getCanonicalUrlStatus(value: string): PostCheckStatus {
  if (!value.trim()) {
    return 'ok';
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? 'good'
      : 'needs_improvement';
  } catch {
    return 'needs_improvement';
  }
}

function normalizeBlocks(content: unknown): Block[] {
  if (Array.isArray(content)) {
    return content as Block[];
  }

  if (typeof content === 'string') {
    if (content.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? (parsed as Block[]) : [];
      } catch {
        return [];
      }
    }

    if (content.trim().length > 0) {
      return [{ type: 'text', value: { text: content } }];
    }
  }

  return [];
}

function scoreChecks(checks: PostDiagnosticCheck[]): PostCheckStatus {
  const failingCount = checks.filter((check) => check.status === 'needs_improvement').length;
  const okayCount = checks.filter((check) => check.status === 'ok').length;

  if (failingCount === 0 && okayCount === 0) {
    return 'good';
  }

  if (failingCount <= 1) {
    return 'ok';
  }

  return 'needs_improvement';
}

function collectTextContent(blocks: Block[]) {
  const chunks: string[] = [];

  for (const block of blocks) {
    if (block.type === 'text' || block.type === 'heading' || block.type === 'quote') {
      if (isNonEmptyString(block.value.text)) {
        chunks.push(block.value.text);
      }
    }

    if (block.type === 'list') {
      for (const item of block.value.items || []) {
        if (isNonEmptyString(item)) {
          chunks.push(item);
        }
      }
    }

    if (block.type === 'faq') {
      for (const item of block.value.items || []) {
        if (isNonEmptyString(item.q)) {
          chunks.push(item.q);
        }
        if (isNonEmptyString(item.a)) {
          chunks.push(item.a);
        }
      }
    }
  }

  return chunks.join(' ');
}

function inspectBlocks(blocks: Block[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  let imageBlocks = 0;
  let missingAltCount = 0;
  let headingCount = 0;
  let scanFriendlyCount = 0;

  blocks.forEach((block, index) => {
    const label = `Block ${index + 1} (${block.type})`;

    switch (block.type) {
      case 'text':
        if (!isNonEmptyString(block.value.text)) {
          errors.push(`${label} is empty.`);
        }
        break;
      case 'heading':
        headingCount += 1;
        if (!isNonEmptyString(block.value.text)) {
          errors.push(`${label} needs heading text.`);
        }
        break;
      case 'image':
        imageBlocks += 1;
        if (!isNonEmptyString(block.value.url)) {
          errors.push(`${label} needs an image.`);
        }
        if (!isNonEmptyString(block.value.alt)) {
          missingAltCount += 1;
        }
        break;
      case 'gallery':
      case 'slider':
        scanFriendlyCount += 1;
        imageBlocks += (block.value.images || []).length;
        if (
          !Array.isArray(block.value.images) ||
          block.value.images.filter(isNonEmptyString).length === 0
        ) {
          errors.push(`${label} needs at least one image.`);
        }
        break;
      case 'quote':
        scanFriendlyCount += 1;
        if (!isNonEmptyString(block.value.text)) {
          errors.push(`${label} needs quote text.`);
        }
        if (!isNonEmptyString(block.value.author)) {
          warnings.push(`${label} is missing an attribution.`);
        }
        break;
      case 'list':
        scanFriendlyCount += 1;
        if ((block.value.items || []).filter(isNonEmptyString).length === 0) {
          errors.push(`${label} needs at least one list item.`);
        }
        break;
      case 'faq':
        scanFriendlyCount += 1;
        if ((block.value.items || []).length === 0) {
          errors.push(`${label} needs at least one FAQ item.`);
          break;
        }

        block.value.items?.forEach((item, itemIndex) => {
          if (!isNonEmptyString(item.q) || !isNonEmptyString(item.a)) {
            errors.push(`${label} has an incomplete FAQ item at row ${itemIndex + 1}.`);
          }
        });
        break;
      default:
        break;
    }
  });

  if (missingAltCount > 0) {
    warnings.push(
      `${missingAltCount} image ${missingAltCount === 1 ? 'block is' : 'blocks are'} missing alt text.`
    );
  }

  return { errors, warnings, imageBlocks, headingCount, scanFriendlyCount };
}

export function normalizePostForEditor(
  source: EditorPostSource,
  fallbackAuthor = 'Admin'
): { post: PostData; blocks: Block[] } {
  const blocks = normalizeBlocks(source.content);
  const authorName =
    typeof source.author === 'object' && source.author
      ? source.author.name || fallbackAuthor
      : typeof source.author === 'string' && source.author.trim()
        ? source.author
        : fallbackAuthor;

  return {
    post: {
      id: typeof source.id === 'string' ? source.id : null,
      title: typeof source.title === 'string' ? source.title : '',
      slug: typeof source.slug === 'string' ? source.slug : '',
      content: typeof source.content === 'string' ? source.content : JSON.stringify(blocks),
      image: typeof source.image === 'string' ? source.image : '',
      status: typeof source.status === 'string' ? source.status : 'draft',
      categories: Array.isArray(source.categories)
        ? source.categories.filter((value): value is string => typeof value === 'string')
        : [],
      meta_description:
        typeof source.metaDescription === 'string'
          ? source.metaDescription
          : typeof source.meta_description === 'string'
            ? source.meta_description
            : '',
      focus_keyphrase:
        typeof source.focusKeyphrase === 'string'
          ? source.focusKeyphrase
          : typeof source.focus_keyphrase === 'string'
            ? source.focus_keyphrase
            : '',
      canonical_url:
        typeof source.canonicalUrl === 'string'
          ? source.canonicalUrl
          : typeof source.canonical_url === 'string'
            ? source.canonical_url
            : '',
      og_image:
        typeof source.ogImage === 'string'
          ? source.ogImage
          : typeof source.og_image === 'string'
            ? source.og_image
            : '',
      seo_score:
        typeof source.seoScore === 'string'
          ? source.seoScore
          : typeof source.seo_score === 'string'
            ? source.seo_score
            : 'needs_improvement',
      readability_score:
        typeof source.readability === 'string'
          ? source.readability
          : typeof source.readability_score === 'string'
            ? source.readability_score
            : 'needs_improvement',
      is_cornerstone:
        typeof source.isCornerstone === 'boolean'
          ? source.isCornerstone
          : typeof source.is_cornerstone === 'boolean'
            ? source.is_cornerstone
            : false,
      author: authorName || fallbackAuthor,
      date:
        typeof source.date === 'string'
          ? source.date.slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      location: '',
    },
    blocks,
  };
}

export function buildPostPayload(post: PostData, blocks: Block[], diagnostics: PostDiagnostics) {
  const slug = post.slug.trim() || slugifyPostTitle(post.title);

  return {
    title: post.title.trim(),
    slug,
    content: JSON.stringify(blocks),
    status: post.status === 'published' ? 'published' : 'draft',
    image: post.image.trim() || null,
    date: post.date || undefined,
    categories: post.categories.map((value) => value.trim()).filter(Boolean),
    isCornerstone: post.is_cornerstone,
    metaDescription: post.meta_description.trim() || null,
    focusKeyphrase: post.focus_keyphrase.trim() || null,
    canonicalUrl: post.canonical_url.trim() || null,
    ogImage: post.og_image.trim() || null,
    seoScore: diagnostics.seoScore,
    readability: diagnostics.readabilityScore,
  };
}

export function analyzePostDraft(post: PostData, blocks: Block[]): PostDiagnostics {
  const bodyText = collectTextContent(blocks);
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const trimmedSlug = post.slug.trim() || slugifyPostTitle(post.title);
  const trimmedMeta = post.meta_description.trim();
  const trimmedKeyphrase = post.focus_keyphrase.trim();
  const {
    errors: blockErrors,
    warnings: blockWarnings,
    imageBlocks,
    headingCount,
    scanFriendlyCount,
  } = inspectBlocks(blocks);

  const seoChecks: PostDiagnosticCheck[] = [
    {
      label: 'Title length',
      status:
        post.title.trim().length >= 20 && post.title.trim().length <= 70
          ? 'good'
          : post.title.trim().length >= 12
            ? 'ok'
            : 'needs_improvement',
      detail:
        post.title.trim().length === 0 ? 'Add a title.' : `${post.title.trim().length} characters.`,
    },
    {
      label: 'Slug',
      status: trimmedSlug ? 'good' : 'needs_improvement',
      detail: trimmedSlug ? `/${trimmedSlug}` : 'Add a slug.',
    },
    {
      label: 'Focus keyphrase',
      status: trimmedKeyphrase ? 'good' : 'needs_improvement',
      detail: trimmedKeyphrase || 'Set a primary keyword.',
    },
    {
      label: 'Meta description',
      status:
        trimmedMeta.length >= 120 && trimmedMeta.length <= 160
          ? 'good'
          : trimmedMeta.length >= 80 && trimmedMeta.length <= 180
            ? 'ok'
            : 'needs_improvement',
      detail: trimmedMeta ? `${trimmedMeta.length} characters.` : 'Add a meta description.',
    },
    {
      label: 'Featured image',
      status: post.image.trim() ? 'good' : 'ok',
      detail: post.image.trim()
        ? 'Featured image selected.'
        : 'Add a featured image for cards and social shares.',
    },
    {
      label: 'Canonical URL',
      status: getCanonicalUrlStatus(post.canonical_url),
      detail: post.canonical_url.trim() || 'Optional unless this post has a canonical source.',
    },
    {
      label: 'Content depth',
      status: wordCount >= 450 ? 'good' : wordCount >= 180 ? 'ok' : 'needs_improvement',
      detail: `${wordCount} words.`,
    },
  ];

  const readabilityChecks: PostDiagnosticCheck[] = [
    {
      label: 'Content blocks',
      status: blocks.length >= 4 ? 'good' : blocks.length >= 1 ? 'ok' : 'needs_improvement',
      detail: `${blocks.length} blocks configured.`,
    },
    {
      label: 'Structure',
      status: headingCount >= 2 ? 'good' : headingCount === 1 ? 'ok' : 'needs_improvement',
      detail: `${headingCount} heading ${headingCount === 1 ? 'block' : 'blocks'}.`,
    },
    {
      label: 'Scan-friendly elements',
      status:
        scanFriendlyCount >= 2 ? 'good' : scanFriendlyCount === 1 ? 'ok' : 'needs_improvement',
      detail: `${scanFriendlyCount} list, quote, gallery, slider, or FAQ sections.`,
    },
    {
      label: 'Media accessibility',
      status:
        imageBlocks === 0
          ? 'ok'
          : blockWarnings.some((warning) => warning.includes('missing alt text'))
            ? 'needs_improvement'
            : 'good',
      detail:
        imageBlocks === 0
          ? 'No inline image blocks yet.'
          : `${imageBlocks} inline media items reviewed.`,
    },
    {
      label: 'Reading time',
      status:
        estimatedReadingMinutes >= 3 && estimatedReadingMinutes <= 12
          ? 'good'
          : estimatedReadingMinutes <= 15
            ? 'ok'
            : 'needs_improvement',
      detail: `${estimatedReadingMinutes} min read.`,
    },
  ];

  const publishErrors = [
    post.title.trim() ? null : 'Add a post title before publishing.',
    trimmedSlug ? null : 'Add a slug before publishing.',
    blocks.length > 0 ? null : 'Add at least one content block before publishing.',
    ...blockErrors,
  ].filter((value): value is string => Boolean(value));

  const publishWarnings = [
    post.categories.length > 0 ? null : 'Add at least one category to improve blog navigation.',
    post.og_image.trim() || post.image.trim()
      ? null
      : 'Add an Open Graph image or featured image for social previews.',
    post.date ? null : 'Set a publish date for editorial consistency.',
    trimmedMeta.length >= 120 && trimmedMeta.length <= 160
      ? null
      : 'Meta description is outside the ideal range for search snippets.',
    trimmedKeyphrase ? null : 'Focus keyphrase is missing.',
    getCanonicalUrlStatus(post.canonical_url) !== 'needs_improvement'
      ? null
      : 'Canonical URL must be a valid absolute URL.',
    ...blockWarnings,
  ].filter((value): value is string => Boolean(value));

  return {
    seoChecks,
    readabilityChecks,
    publishErrors,
    publishWarnings,
    seoScore: scoreChecks(seoChecks),
    readabilityScore: scoreChecks(readabilityChecks),
    wordCount,
    estimatedReadingMinutes,
    blockWarnings,
  };
}
