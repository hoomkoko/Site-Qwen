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
    <section className="home-guides" aria-label="Travel guides">
      <div className="container">
        <div className="home-section-head home-section-head--with-actions">
          <div>
            <span className="home-badge">Travel Guides</span>
            <h2>Editorial guidance that shortens planning time</h2>
            <p>Inspiration, logistics, and local tips connected directly to your booking journey.</p>
          </div>
          <Link href="/blog" className="home-btn home-btn--ghost">
            View all guides
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="home-guide-grid">
          {posts.map((post) => (
            <GuideCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}
