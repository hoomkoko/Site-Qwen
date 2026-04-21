'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { postsApi } from '@/lib/api-client';
import { ArrowRight } from 'lucide-react';

export default function BlogPage() {
  const { t } = useI18n();
  interface BlogPost {
    id: string;
    title: string;
    slug: string;
    status?: string;
    image?: string | null;
    date?: string | null;
    categories?: string[];
    metaDescription?: string | null;
  }

  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    postsApi
      .list({ limit: '1000' })
      .then((res) => {
        setAllPosts((res.posts || []).filter((p: BlogPost) => p.status === 'published'));
      })
      .catch(() => setAllPosts([]));
  }, []);

  const categories = useMemo(
    () => [...new Set(allPosts.flatMap((p) => p.categories || []))],
    [allPosts]
  );
  const [activeCat, setActiveCat] = useState('all');

  const filtered =
    activeCat === 'all' ? allPosts : allPosts.filter((p) => p.categories?.includes(activeCat));

  return (
    <>
      <section style={{ padding: '7rem 0 4rem', background: '#f8fafc', textAlign: 'center' }}>
        <div className="container">
          <span
            style={{
              color: 'var(--primary)',
              fontWeight: 700,
              fontSize: '0.9rem',
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {t('explore_journal') || 'Explore Our Journal'}
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              color: 'var(--secondary)',
              marginBottom: '1.25rem',
            }}
          >
            {t('blog_main_title') || 'Insights & Stories'}
          </h1>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '1.5rem',
              marginBottom: '5rem',
              flexWrap: 'wrap',
            }}
          >
            <button
              className={`cursor-pointer rounded-full border px-8 py-3 font-bold transition-colors ${activeCat === 'all' ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
              onClick={() => setActiveCat('all')}
            >
              {t('all_stories') || 'All Stories'}
            </button>
            {categories.map((cat: string) => (
              <button
                key={cat}
                className={`cursor-pointer rounded-full border px-8 py-3 font-bold transition-colors ${activeCat === cat ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
                onClick={() => setActiveCat(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 1200, margin: '0 auto 10rem', padding: '0 2rem' }}>
        {filtered.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '5rem', color: '#94a3b8' }}>
            No posts found in this category.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '3rem' }}>
            {filtered.map((post) => (
              <article
                key={post.id}
                style={{
                  background: 'white',
                  borderRadius: 35,
                  overflow: 'hidden',
                  border: '1px solid #f1f5f9',
                  transition: 'all 0.5s',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ height: 250, position: 'relative', overflow: 'hidden' }}>
                  {post.image && (
                    <Image
                      src={post.image}
                      alt={post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      style={{ objectFit: 'cover' }}
                    />
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      top: 25,
                      left: 25,
                      background: 'white',
                      color: 'var(--secondary)',
                      padding: '0.5rem 1.2rem',
                      borderRadius: 50,
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      letterSpacing: 1,
                      textTransform: 'uppercase',
                    }}
                  >
                    {post.categories?.[0] || 'TRAVEL'}
                  </span>
                </div>
                <div
                  style={{ padding: '2.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}
                >
                  <span
                    style={{
                      fontSize: '0.85rem',
                      color: '#94a3b8',
                      marginBottom: '1rem',
                      fontWeight: 500,
                    }}
                  >
                    {post.date}
                  </span>
                  <h3
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '1.6rem',
                      color: 'var(--secondary)',
                      marginBottom: '1.2rem',
                      lineHeight: 1.3,
                    }}
                  >
                    {post.title}
                  </h3>
                  <p
                    style={{
                      color: '#64748b',
                      lineHeight: 1.7,
                      marginBottom: '2rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {post.metaDescription || ''}
                  </p>
                  <Link
                    href={`/blog/${post.slug}`}
                    style={{
                      marginTop: 'auto',
                      color: 'var(--primary)',
                      fontWeight: 800,
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: '0.95rem',
                    }}
                  >
                    {t('continue_reading') || 'Continue Reading'} <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
