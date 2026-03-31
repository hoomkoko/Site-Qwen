import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HomePost } from '../types';
import { GuideCard } from './GuideCard';

interface TravelGuidesSectionProps {
  posts: HomePost[];
}

export function TravelGuidesSection({ posts }: TravelGuidesSectionProps) {
  if (!posts.length) return null;

  const displayPosts = posts.slice(0, 2);

  return (
    <section className="home-guides" aria-label="Travel guides">
      <div className="container">
        <div className="home-section-head home-section-head--with-actions">
          <div>
            <span className="home-badge">Travel Guides</span>
            <h2>Plan smarter with local insights</h2>
            <p>Inspiration, logistics, and tips to complement your booking.</p>
          </div>
          <Link href="/blog" className="home-btn home-btn--ghost">
            Read all guides
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="home-guide-grid home-guide-grid--compact">
          {displayPosts.map((post) => (
            <GuideCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}
