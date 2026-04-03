import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HomePost } from '../types';
import { GuideCard } from './GuideCard';

interface TravelGuidesSectionProps {
  posts: HomePost[];
}

export function TravelGuidesSection({ posts }: TravelGuidesSectionProps) {
  if (!posts.length) return null;

  return (
    <section className="py-section bg-white" aria-label="Travel guides">
      <div className="container">
        <div className="mb-8 flex flex-col items-start gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="bg-marine/10 font-ui text-marine inline-flex items-center rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-wide uppercase">
              Travel Guides
            </span>
            <h2 className="mt-2 text-[clamp(1.45rem,2.9vw,2.35rem)] font-bold">
              Editorial guidance that shortens planning time
            </h2>
            <p className="text-muted-foreground mt-2 max-w-[64ch]">
              Inspiration, logistics, and local tips connected directly to your booking journey.
            </p>
          </div>
          <Link
            href="/blog"
            className="border-border font-ui text-foreground hover:border-marine hover:bg-marine/5 inline-flex items-center gap-1.5 rounded-xl border bg-white px-4 py-3 text-sm font-bold no-underline transition-all hover:-translate-y-px hover:shadow-md"
          >
            View all guides
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <GuideCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}
