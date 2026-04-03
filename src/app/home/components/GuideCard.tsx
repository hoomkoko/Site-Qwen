import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock } from 'lucide-react';
import type { HomePost } from '../types';

interface GuideCardProps {
  post: HomePost;
}

export function GuideCard({ post }: GuideCardProps) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group border-border hover:shadow-card-hover overflow-hidden rounded-2xl border bg-white text-inherit no-underline transition-all hover:-translate-y-0.5"
    >
      <div className="relative aspect-[16/10] bg-gradient-to-br from-blue-100 to-sky-50">
        {post.image ? (
          <Image
            src={post.image}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            style={{ objectFit: 'cover' }}
          />
        ) : null}
        <span className="font-ui text-marine absolute top-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[0.68rem] font-bold uppercase">
          {post.categories[0] || 'Travel Guide'}
        </span>
      </div>

      <div className="p-4">
        <h3 className="m-0 line-clamp-2 text-base font-bold">{post.title}</h3>
        <p className="text-muted-foreground mt-2 line-clamp-3 text-[0.86rem]">
          {post.metaDescription || 'Tips, routes, and practical planning guidance from our team.'}
        </p>
        <div className="text-muted-foreground mt-2.5 flex gap-3 text-xs">
          <span className="inline-flex items-center gap-1">
            <Clock size={13} />
            {post.readingTimeMinutes} min read
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar size={13} />
            {new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </div>
    </Link>
  );
}
