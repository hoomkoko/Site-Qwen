'use client';
import { Anchor, Compass, ShieldCheck, Headphones } from 'lucide-react';

const whyBookItems = [
  {
    icon: <Anchor size={20} />,
    title: 'Verified Fleets',
    description: 'Every vessel in our collection undergoes a rigorous 50-point inspection before listing.',
  },
  {
    icon: <Compass size={20} />,
    title: 'Local Experts',
    description: 'Access hidden bays and exclusive experiences known only to native captains.',
  },
  {
    icon: <ShieldCheck size={20} />,
    title: 'Curated Comfort',
    description: 'Premium amenities and editorial-level service standards on every single trip.',
  },
  {
    icon: <Headphones size={20} />,
    title: '24/7 Concierge',
    description: 'Dedicated marine concierge at your service from booking until docking.',
  },
];

export function WhyBookSeaLand() {
  return (
    <section className="home-why" aria-label="Why book with SeaLand">
      <div className="container">
        <div className="home-section-head">
          <span className="home-badge home-badge--secondary">Our Standard</span>
          <h2>The Nautical Curator Advantage</h2>
        </div>
        <div className="home-why__grid">
          {whyBookItems.map((item) => (
            <article key={item.title} className="home-why__item group">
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
