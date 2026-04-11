'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { postsApi, toursApi } from '@/lib/api-client';
import { sanitizeHtml } from '@/lib/security';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { ChevronLeft, ChevronRight, Instagram, Phone, Music2, TrendingUp } from 'lucide-react';

interface Block {
  type: string;
  value: string | string[];
}

interface Post {
  id: string;
  slug: string;
  title: string;
  image?: string;
  categories?: string[];
  author?: string;
  date: string;
  content?: string;
  status?: string;
}

interface Tour {
  id: string | number;
  slug?: string;
  title: string;
  image: string;
  price: number;
}

function renderBlock(block: Block, idx: number) {
  switch (block.type) {
    case 'heading':
      return <h2 key={idx}>{block.value as string}</h2>;
    case 'quote':
      return <blockquote key={idx}>{block.value as string}</blockquote>;
    case 'image':
      return (
        <div
          key={idx}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16/9',
            borderRadius: 20,
            overflow: 'hidden',
            margin: '2.5rem 0',
          }}
        >
          <Image
            src={block.value as string}
            alt="Content image"
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            style={{ objectFit: 'cover' }}
          />
        </div>
      );
    case 'gallery': {
      const imgs = Array.isArray(block.value) ? block.value : [];
      return (
        <div key={idx} className="post-gallery">
          {imgs.map((img, i) => (
            <div key={i} className="gallery-img-wrapper">
              <Image
                src={img}
                alt=""
                fill
                sizes="(max-width:640px) 100vw, 33vw"
                style={{ objectFit: 'cover' }}
              />
            </div>
          ))}
        </div>
      );
    }
    case 'slider': {
      const imgs = Array.isArray(block.value) ? block.value : [];
      return <SliderBlock key={idx} images={imgs} />;
    }
    case 'list': {
      const items = (block.value as string).split('\n').filter((li) => li.trim());
      return (
        <ul key={idx} style={{ margin: '2.5rem 0', paddingLeft: '1rem', listStyle: 'none' }}>
          {items.map((li, i) => (
            <li
              key={i}
              style={{ marginBottom: '1.2rem', display: 'flex', gap: 15, alignItems: 'flex-start' }}
            >
              <span
                style={{
                  color: 'var(--primary)',
                  fontWeight: 900,
                  background: 'rgba(89, 69, 174, 0.1)',
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                ✓
              </span>
              <span>{li.replace(/^[•-]\s*/, '')}</span>
            </li>
          ))}
        </ul>
      );
    }
    default:
      return (
        <p
          key={idx}
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(((block.value as string) || '').replace(/\n/g, '<br>')),
          }}
        />
      );
  }
}

function SliderBlock({ images }: { images: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="post-slider-container" style={{ position: 'relative' }}>
      <button
        className="slider-nav prev"
        onClick={() => ref.current?.scrollBy({ left: -600, behavior: 'smooth' })}
        style={{
          position: 'absolute',
          left: 20,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 10,
          background: 'white',
          border: 'none',
          borderRadius: '50%',
          width: 50,
          height: 50,
          cursor: 'pointer',
          boxShadow: '0 10px 20px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChevronLeft size={20} />
      </button>
      <div ref={ref} className="post-slider">
        {images.map((img, i) => (
          <div key={i} className="slider-item-wrapper">
            <Image
              src={img}
              alt=""
              fill
              sizes="100vw"
              style={{ objectFit: 'cover' }}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          </div>
        ))}
      </div>
      <button
        className="slider-nav next"
        onClick={() => ref.current?.scrollBy({ left: 600, behavior: 'smooth' })}
        style={{
          position: 'absolute',
          right: 20,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 10,
          background: 'white',
          border: 'none',
          borderRadius: '50%',
          width: 50,
          height: 50,
          cursor: 'pointer',
          boxShadow: '0 10px 20px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
}

export default function BlogDetailClient() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();

  const [post, setPost] = useState<Post | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [tours, setTours] = useState<Tour[]>([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroActive, setHeroActive] = useState(false);

  useEffect(() => {
    const slugStr = params.slug as string;
    const previewMode = searchParams.get('preview') === '1' ? { preview: '1' } : undefined;
    Promise.all([postsApi.get(slugStr, previewMode), toursApi.list({ limit: '4' })])
      .then(([foundPost, toursRes]) => {
        const postRecord =
          typeof foundPost === 'object' && foundPost !== null && 'post' in foundPost
            ? foundPost.post
            : foundPost;
        if (!postRecord) {
          router.push('/blog');
          return;
        }
        const normalizedPost: Post = {
          id: postRecord.id || slugStr,
          slug: postRecord.slug || slugStr,
          title: postRecord.title || '',
          image: postRecord.image || undefined,
          categories: postRecord.categories || [],
          author:
            typeof postRecord.author === 'string'
              ? postRecord.author
              : postRecord.author?.name || undefined,
          date: postRecord.date || '',
          content: typeof postRecord.content === 'string' ? postRecord.content : '',
          status: postRecord.status,
        };
        setPost(normalizedPost);

        // Parse blocks
        if (normalizedPost.content && normalizedPost.content.startsWith('[')) {
          try {
            setBlocks(JSON.parse(normalizedPost.content));
          } catch {
            setBlocks([{ type: 'text', value: normalizedPost.content }]);
          }
        } else {
          setBlocks([{ type: 'text', value: normalizedPost.content || t('no_content') }]);
        }

        // Trending tours
        const trendingTours: Tour[] = (toursRes.tours || []).slice(0, 4).map((tour) => ({
          id: tour.id,
          slug: tour.slug || undefined,
          title: tour.title,
          image: tour.image || tour.mainImage || '',
          price: Number(tour.price || tour.basePrice || 0),
        }));
        setTours(trendingTours);

        // Activate hero
        setTimeout(() => setHeroActive(true), 100);
      })
      .catch(() => {
        router.push('/blog');
      });
  }, [params.slug, router, searchParams, t]);

  useEffect(() => {
    const handleScroll = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrollProgress(height > 0 ? (winScroll / height) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!post) return null;

  return (
    <>
      {/* Reading progress bar */}
      <div id="reading-progress" style={{ width: `${scrollProgress}%` }} />

      <section className={`post-hero ${heroActive ? 'active' : ''}`} id="post-hero">
        {post.image && (
          <Image
            src={post.image}
            alt={post.title}
            fill
            className="post-hero-bg"
            sizes="100vw"
            style={{ objectFit: 'cover' }}
            priority
          />
        )}
        <div className="hero-content">
          <span className="post-category-tag">
            {(post.categories && post.categories[0]) || 'Travel Guide'}
          </span>
          <h1 className="post-main-title">{post.title}</h1>
          <div style={{ fontWeight: 500, fontSize: '1.1rem', opacity: 0.8, letterSpacing: 1 }}>
            <span>{post.date}</span> &bull;{' '}
            <span>
              {t('by_author')} {post.author || 'SeaLand Team'}
            </span>
          </div>
        </div>
      </section>

      <div className="post-container">
        <article className="post-content-area">
          <div className="post-body">{blocks.map((b, i) => renderBlock(b, i))}</div>
        </article>

        <aside className="post-sidebar">
          <div className="sticky-card">
            <div className="sidebar-widget author-card">
              <Image
                src="/logolar/SealandLogo.png"
                alt="SeaLand"
                width={80}
                height={80}
                style={{ objectFit: 'contain', width: 'auto', height: 'auto' }}
              />
              <h3>SeaLand Trip</h3>
              <p>
                Crafting unforgettable luxury experiences in Istanbul. Join us for unique sunsets
                and high-end city escapes.
              </p>
              <div className="social-share-sidebar">
                <a
                  href="https://www.instagram.com/sealandtrip/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="share-btn"
                  aria-label="Instagram"
                >
                  <Instagram size={18} />
                </a>
                <button
                  type="button"
                  className="share-btn"
                  aria-label="Share on WhatsApp"
                  onClick={() =>
                    window.open(
                      `https://api.whatsapp.com/send?text=Check out this post: ${window.location.href}`,
                      '_blank'
                    )
                  }
                >
                  <Phone size={18} />
                </button>
                <a
                  href="https://www.tiktok.com/@sealandtrip"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="share-btn"
                  aria-label="TikTok"
                >
                  <Music2 size={18} />
                </a>
              </div>
            </div>

            <div className="sidebar-widget">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} />
                {t('trending_tours')}
              </h3>
              <div id="recommended-tours">
                {tours.map((tour) => (
                  <Link
                    key={tour.id}
                    href={`/tours/${tour.slug || tour.id}`}
                    className="mini-tour-card"
                  >
                    <div className="mini-tour-card-img">
                      <Image
                        src={tour.image}
                        alt={tour.title}
                        fill
                        sizes="70px"
                        style={{ objectFit: 'cover', borderRadius: 14 }}
                      />
                    </div>
                    <div className="mini-tour-info">
                      <h4>{tour.title}</h4>
                      <div className="price">
                        {t('from')} {formatPrice(tour.price)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <style jsx>{`
        #reading-progress {
          position: fixed;
          top: 0;
          left: 0;
          height: 4px;
          background: linear-gradient(90deg, var(--primary), var(--accent, #ff6b6b));
          z-index: 9999;
          transition: width 0.1s linear;
          border-radius: 0 2px 2px 0;
        }
        .post-hero {
          position: relative;
          height: 70vh;
          min-height: 500px;
          display: flex;
          align-items: flex-end;
          padding: 4rem;
          overflow: hidden;
        }
        .post-hero::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to top,
            rgba(0, 0, 0, 0.85) 0%,
            rgba(0, 0, 0, 0.2) 50%,
            rgba(0, 0, 0, 0.1) 100%
          );
        }
        .post-hero-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition:
            transform 1.5s ease,
            opacity 1s ease;
          opacity: 0;
          transform: scale(1.1);
        }
        .post-hero.active .post-hero-bg {
          opacity: 1;
          transform: scale(1);
        }
        .post-hero .hero-content {
          position: relative;
          z-index: 2;
          color: white;
          max-width: 800px;
        }
        .post-category-tag {
          background: var(--primary);
          color: white;
          padding: 8px 20px;
          border-radius: 30px;
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
          display: inline-block;
          margin-bottom: 1.5rem;
        }
        .post-main-title {
          font-size: 4rem;
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 1.5rem;
          font-family: var(--font-heading);
        }
        .post-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 4rem 2rem;
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 4rem;
        }
        .post-body {
          font-size: 1.15rem;
          line-height: 1.9;
          color: #334155;
        }
        .post-body h2 {
          font-size: 2rem;
          font-weight: 800;
          color: var(--secondary, #1e293b);
          margin: 3rem 0 1.5rem;
          font-family: var(--font-heading);
        }
        .post-body blockquote {
          background: linear-gradient(135deg, #f8f7ff 0%, #f1f0ff 100%);
          border-left: 5px solid var(--primary);
          padding: 2rem 2.5rem;
          margin: 2.5rem 0;
          border-radius: 0 20px 20px 0;
          font-style: italic;
          font-size: 1.2rem;
          color: #475569;
        }
        .post-body p {
          margin-bottom: 1.8rem;
        }
        .post-gallery {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
          margin: 2.5rem 0;
          border-radius: 20px;
          overflow: hidden;
        }
        .post-gallery :global(.gallery-img-wrapper) {
          position: relative;
          width: 100%;
          height: 280px;
          border-radius: 15px;
          overflow: hidden;
          transition: transform 0.4s ease;
          cursor: pointer;
        }
        .post-gallery :global(.gallery-img-wrapper:hover) {
          transform: scale(1.03);
        }
        .post-gallery :global(.gallery-img-wrapper:first-child) {
          grid-column: span 2;
          height: 350px;
        }
        .post-sidebar {
          padding-top: 2rem;
        }
        .sticky-card {
          position: sticky;
          top: 100px;
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }
        .sidebar-widget {
          background: #f8fafc;
          border-radius: 25px;
          padding: 2rem;
          border: 1px solid #eef2f6;
        }
        .sidebar-widget h3 {
          font-size: 1.1rem;
          font-weight: 800;
          color: var(--secondary, #1e293b);
          margin-bottom: 1.5rem;
        }
        .author-card {
          text-align: center;
        }
        .author-card img {
          width: 80px;
          height: 80px;
          object-fit: contain;
          margin-bottom: 1rem;
        }
        .author-card p {
          font-size: 0.9rem;
          color: #64748b;
          line-height: 1.6;
          margin-top: 0.8rem;
        }
        .social-share-sidebar {
          display: flex;
          justify-content: center;
          gap: 1rem;
          margin-top: 1.5rem;
        }
        .share-btn {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--secondary, #1e293b);
          transition: all 0.3s;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        }
        .share-btn:hover {
          background: var(--primary);
          color: white;
          transform: translateY(-2px);
        }
        .mini-tour-card {
          display: flex;
          gap: 14px;
          padding: 12px 0;
          border-bottom: 1px solid #eef2f6;
          text-decoration: none;
          color: inherit;
          transition: all 0.3s;
        }
        .mini-tour-card:hover {
          transform: translateX(5px);
        }
        .mini-tour-card :global(.mini-tour-card-img) {
          position: relative;
          width: 70px;
          height: 70px;
          border-radius: 14px;
          overflow: hidden;
          flex-shrink: 0;
        }
        .mini-tour-info h4 {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--secondary, #1e293b);
          margin-bottom: 4px;
        }
        .mini-tour-info .price {
          color: var(--primary);
          font-weight: 700;
          font-size: 0.85rem;
        }
        .post-slider-container {
          position: relative;
          margin: 2.5rem 0;
        }
        .post-slider {
          display: flex;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          gap: 1.5rem;
          border-radius: 40px;
          scrollbar-width: none;
          scroll-behavior: smooth;
        }
        .post-slider::-webkit-scrollbar {
          display: none;
        }
        .post-slider :global(.slider-item-wrapper) {
          position: relative;
          min-width: 100%;
          height: 550px;
          border-radius: 40px;
          overflow: hidden;
          scroll-snap-align: center;
        }
        @media (max-width: 1024px) {
          .post-container {
            grid-template-columns: 1fr;
            gap: 3rem;
          }
          .post-sidebar {
            padding-top: 0;
          }
          .sticky-card {
            position: static;
          }
          .post-main-title {
            font-size: 2.5rem;
          }
          .post-hero {
            padding: 2rem;
            min-height: 400px;
          }
          .post-gallery {
            grid-template-columns: repeat(2, 1fr);
          }
          .post-gallery :global(.gallery-img-wrapper:first-child) {
            grid-column: span 2;
            height: 280px;
          }
        }
        @media (max-width: 640px) {
          .post-hero {
            height: 50vh;
            min-height: 320px;
            padding: 1.5rem;
          }
          .post-main-title {
            font-size: 1.75rem;
          }
          .post-container {
            padding: 2rem 1rem;
            gap: 2rem;
          }
          .post-body {
            font-size: 1rem;
          }
          .post-body h2 {
            font-size: 1.5rem;
            margin: 2rem 0 1rem;
          }
          .post-body blockquote {
            padding: 1.2rem 1.5rem;
            font-size: 1rem;
            margin: 1.5rem 0;
          }
          .post-gallery {
            grid-template-columns: 1fr;
          }
          .post-gallery :global(.gallery-img-wrapper) {
            height: 200px;
          }
          .post-gallery :global(.gallery-img-wrapper:first-child) {
            grid-column: span 1;
            height: 200px;
          }
          .post-slider :global(.slider-item-wrapper) {
            height: 300px;
          }
          .post-category-tag {
            font-size: 0.75rem;
            padding: 6px 14px;
          }
        }
      `}</style>
    </>
  );
}
