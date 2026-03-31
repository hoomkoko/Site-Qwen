'use client';

import { CalendarCheck, Map, ShieldCheck, Ticket } from 'lucide-react';
import type { HomeReview } from '../types';
import { FeaturedReviewsRail } from './FeaturedReviewsRail';

interface TrustSocialProofSectionProps {
  avgRating: number;
  reviewsTotal: number;
  experiencesTotal: number;
  reviews: HomeReview[];
}

const trustPillars = [
  {
    icon: <ShieldCheck size={20} />,
    title: 'Free Cancellation',
    description: 'Cancel up to 24 hours before for a full refund on most experiences.',
  },
  {
    icon: Ticket,
    title: 'Instant Confirmation',
    description: 'Get your e-ticket immediately after booking — no waiting.',
  },
  {
    icon: Map,
    title: 'Best Price Guarantee',
    description: 'Find a lower price? We\'ll match it, no questions asked.',
  },
  {
    icon: CalendarCheck,
    title: '24/7 Support',
    description: 'Real humans available around the clock via WhatsApp, email, and phone.',
  },
];

export function TrustSocialProofSection({
  avgRating,
  reviewsTotal,
  experiencesTotal,
  reviews,
}: TrustSocialProofSectionProps) {
  return (
    <section className="home-trust-proof" aria-label="Trust signals and traveler reviews">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge">Trusted by Travelers</span>
          <h2>Book with complete confidence</h2>
        </div>

        <div className="home-trust-proof__layout">
          {/* Left: Trust pillars */}
          <div className="home-trust-proof__pillars">
            {trustPillars.map((pillar) => (
              <article key={pillar.title} className="home-trust-proof__pillar">
                <span className="home-trust-proof__pillar-icon">
                  {typeof pillar.icon === 'function' ? <pillar.icon size={20} /> : pillar.icon}
                </span>
                <div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </div>
              </article>
            ))}

            <div className="home-trust-proof__stats-row">
              <div className="home-trust-proof__stat">
                <strong>{avgRating.toFixed(1)}</strong>
                <span>Avg rating</span>
              </div>
              <div className="home-trust-proof__stat">
                <strong>{reviewsTotal.toLocaleString()}+</strong>
                <span>Verified reviews</span>
              </div>
              <div className="home-trust-proof__stat">
                <strong>{experiencesTotal}+</strong>
                <span>Experiences</span>
              </div>
            </div>
          </div>

          {/* Right: Featured review cards */}
          <div className="home-trust-proof__reviews">
            <FeaturedReviewsRail reviews={reviews} />
          </div>
        </div>
      </div>
    </section>
  );
}
