'use client';

import { CalendarCheck, Map, ShieldCheck, Ticket } from 'lucide-react';

interface WhyBookItem {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const whyBookItems: WhyBookItem[] = [
  {
    icon: <Ticket size={20} />,
    title: 'Fair pricing, no surprises',
    description: 'Transparent pricing with clear inclusions, instant totals, and no checkout shock.',
  },
  {
    icon: <Map size={20} />,
    title: 'Curated local experiences',
    description: 'Top-rated Istanbul and Turkey experiences selected for quality and consistency.',
  },
  {
    icon: <CalendarCheck size={20} />,
    title: 'Fast booking flow',
    description: 'Search, compare, and reserve in minutes with instant confirmations.',
  },
  {
    icon: <ShieldCheck size={20} />,
    title: 'Trusted traveler support',
    description: 'Real support channels, verified reviews, and responsive pre-trip assistance.',
  },
];

export function WhyBookSeaLand() {
  return (
    <section className="home-why" aria-label="Why book with SeaLand">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge">Why Book With SeaLand</span>
          <h2>Confidence-first booking for modern travelers</h2>
          <p>Built for discovery and certainty, from first search to confirmed ticket.</p>
        </div>
        <div className="home-why__grid">
          {whyBookItems.map((item) => (
            <article key={item.title} className="home-why__item">
              <span className="home-why__icon">{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
