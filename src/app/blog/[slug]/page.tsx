import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import BlogDetailClient from './BlogDetailClient';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.post.findUnique({
    where: { slug },
    select: { title: true, metaDescription: true, image: true, date: true, focusKeyphrase: true },
  });

  if (!post) return { title: 'Post Not Found | SeaLand Trip' };

  const desc = post.metaDescription ?? '';
  const url = `https://sealandtrip.com/blog/${slug}`;

  return {
    title: `${post.title} | SeaLand Trip Blog`,
    description: desc,
    keywords: post.focusKeyphrase ?? '',
    openGraph: {
      title: post.title,
      description: desc,
      images: post.image ? [{ url: post.image }] : [],
      type: 'article',
      url,
      publishedTime: post.date.toISOString(),
    },
    alternates: { canonical: url },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await prisma.post.findUnique({
    where: { slug },
    select: { title: true, metaDescription: true, image: true, date: true, categories: true },
  });

  const jsonLd = post ? {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription ?? '',
    image: post.image ?? '',
    datePublished: post.date.toISOString(),
    url: `https://sealandtrip.com/blog/${slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'SeaLand Trip',
      url: 'https://sealandtrip.com',
    },
  } : null;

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
