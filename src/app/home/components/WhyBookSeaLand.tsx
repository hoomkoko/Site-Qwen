'use client';

import { Clock, Shield, Star, Calendar } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const whyBookItems = [
  {
    icon: <Clock size={24} />,
    title: '24/7 Customer Support',
    description: 'No matter the time zone, our team is always here to help.',
    colorClass: 'home-why__icon--blue',
  },
  {
    icon: <Shield size={24} />,
    title: 'Local Experts',
    description: 'Access hidden bays and exclusive experiences known only to native captains.',
    colorClass: 'home-why__icon--green',
  },
  {
    icon: <Star size={24} />,
    title: 'Verified Reviews',
    description: 'Plan and book with confidence using authentic reviews from real travelers.',
    colorClass: 'home-why__icon--amber',
  },
  {
    icon: <Calendar size={24} />,
    title: 'Flexible Booking',
    description: 'Free cancellation and reserve-now-pay-later options on most experiences.',
    colorClass: 'home-why__icon--purple',
  },
];

export function WhyBookSeaLand() {
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const handler = () => {
      const itemWidth = grid.scrollWidth / whyBookItems.length;
      setActiveIndex(Math.round(grid.scrollLeft / itemWidth));
    };
    grid.addEventListener('scroll', handler, { passive: true });
    return () => grid.removeEventListener('scroll', handler);
  }, []);

  return (
    <section className="home-why" aria-label="Why book with SeaLand">
      <div className="container">
        <h2 className="home-why__heading">Why Book with SeaLand?</h2>
        <div className="home-why__grid" ref={gridRef}>
          {whyBookItems.map((item) => (
            <article key={item.title} className="home-why__item">
              <span className={`home-why__icon ${item.colorClass}`}>{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
        <div className="home-why__dots" aria-hidden="true">
          {whyBookItems.map((_, i) => (
            <span key={i} className={`home-why__dot${i === activeIndex ? ' home-why__dot--active' : ''}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
