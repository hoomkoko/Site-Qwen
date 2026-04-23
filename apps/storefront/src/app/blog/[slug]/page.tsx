import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { hasAdminAccess } from '@/features/admin/shared/utils/permissions';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import BlogDetailClient from './BlogDetailClient';

export const dynamic = 'force-dynamic';

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || 'https://sitesealandtrip.duckdns.org'
).replace(/\/$/, '');

interface Props {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function canUsePreview(
  searchParams?: Promise<Record<string, string | string[] | undefined>>
) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const wantsPreview = getSingleParam(resolvedSearchParams.preview) === '1';
  if (!wantsPreview) {
    return false;
  }

  const user = await getCurrentUser();
  return hasAdminAccess(user?.role);
}

async function getAccessiblePost(slug: string, previewMode: boolean) {
  return prisma.post.findFirst({
    where: previewMode
      ? { slug }
      : {
          slug,
          status: 'published',
          date: { lte: new Date() },
        },
    select: {
      title: true,
      metaDescription: true,
      image: true,
      ogImage: true,
      canonicalUrl: true,
      date: true,
      focusKeyphrase: true,
      categories: true,
    },
  });
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const previewMode = await canUsePreview(searchParams);
  const post = await getAccessiblePost(slug, previewMode);

  if (!post) return { title: 'Post Not Found | SeaLand Trip' };

  const desc = post.metaDescription ?? '';
  const url = post.canonicalUrl || `${BASE_URL}/blog/${slug}`;
  const ogImage = post.ogImage || post.image;

  return {
    title: `${post.title} | SeaLand Trip Blog`,
    description: desc,
    keywords: post.focusKeyphrase ?? '',
    openGraph: {
      title: post.title,
      description: desc,
      images: ogImage ? [{ url: ogImage }] : [],
      type: 'article',
      url,
      publishedTime: post.date.toISOString(),
    },
    alternates: { canonical: url },
  };
}

export default async function BlogPostPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const previewMode = await canUsePreview(searchParams);
  const post = await getAccessiblePost(slug, previewMode);

  if (!post) {
    notFound();
  }

  const jsonLd = post
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.metaDescription ?? '',
        image: post.ogImage ?? post.image ?? '',
        datePublished: post.date.toISOString(),
        url: post.canonicalUrl || `${BASE_URL}/blog/${slug}`,
        publisher: {
          '@type': 'Organization',
          name: 'SeaLand Trip',
          url: BASE_URL,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <BlogDetailClient />
    </>
  );
}
