import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock } from 'lucide-react';
import type { HomePost } from '../types';

interface GuideCardProps {
  post: HomePost;
}

export function GuideCard({ post }: GuideCardProps) {
  return (
    <Link href={`/blog/${post.slug}`} className="home-guide-card">
      <div className="home-guide-card__image">
        {post.image ? (
          <Image
            src={post.image}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            style={{ objectFit: 'cover' }}
          />
        ) : null}
        <span className="home-guide-card__category">{post.categories[0] || 'Travel Guide'}</span>
      </div>

      <div className="home-guide-card__body">
        <h3>{post.title}</h3>
        <p>{post.metaDescription || 'Tips, routes, and practical planning guidance from our team.'}</p>
        <div className="home-guide-card__meta">
          <span>
            <Clock size={13} />
            {post.readingTimeMinutes} min read
          </span>
          <span>
            <Calendar size={13} />
            {new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </div>
    </Link>
  );
}
