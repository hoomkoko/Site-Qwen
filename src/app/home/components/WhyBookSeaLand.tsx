'use client';

import { Clock, Shield, Star, Calendar } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/context/I18nContext';

const whyBookItems = [
  {
    icon: <Clock size={18} />,
    title: '24/7 Customer Support',
    description: 'No matter the time zone, our team is always here to help.',
    iconColor: 'bg-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
  },
  {
    icon: <Shield size={18} />,
    title: 'Local Experts',
    description: 'Access hidden bays and exclusive experiences known only to native captains.',
    iconColor: 'bg-green-100 text-green-600 group-hover:bg-green-600 group-hover:text-white',
  },
  {
    icon: <Star size={18} />,
    title: 'Verified Reviews',
    description: 'Plan and book with confidence using authentic reviews from real travelers.',
    iconColor: 'bg-amber-100 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
  },
  {
    icon: <Calendar size={18} />,
    title: 'Flexible Booking',
    description: 'Free cancellation and reserve-now-pay-later options on most experiences.',
    iconColor: 'bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
  },
];

export function WhyBookSeaLand() {
  const { t } = useI18n();
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const items = Array.from(grid.children) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveIndex(items.indexOf(entry.target as HTMLElement));
          }
        });
      },
      { root: grid, threshold: 0.6 }
    );

    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="home-why bg-(--bg-section-alt) py-8" aria-label="Why book with SeaLand">
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div className="home-why__header">
          <span className="home-eyebrow">{t('why_book_eyebrow')}</span>
          <h2 className="home-why__title mb-6 text-center text-[clamp(1.1rem,2vw,1.4rem)]">
            Why Book with SeaLand?
          </h2>
        </div>
        <div
          className="home-why__grid grid grid-cols-4 gap-6 max-md:snap-x max-md:snap-mandatory max-md:grid-cols-[repeat(4,75vw)] max-md:gap-4 max-md:overflow-x-auto max-md:scroll-smooth"
          ref={gridRef}
        >
          {whyBookItems.map((item) => (
            <article
              key={item.title}
              className="home-why__item group flex flex-col items-center text-center"
            >
              <span
                className={`home-why__icon mb-3 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[transform,background,color] duration-300 group-hover:scale-110 ${item.iconColor}`}
              >
                {item.icon}
              </span>
              <h3 className="home-why__item-title mb-1.5 text-sm! font-bold">{item.title}</h3>
              <p className="home-why__item-copy m-0 max-w-[22ch] text-xs leading-relaxed text-gray-500">
                {item.description}
              </p>
            </article>
          ))}
        </div>
        {/* Mobile dots indicator */}
        <div
          className="home-why__dots mt-4 hidden justify-center gap-1.5 max-md:flex"
          aria-hidden="true"
        >
          {whyBookItems.map((_, i) => (
            <span
              key={i}
              className={`size-2 rounded-full transition-colors duration-200 ${
                i === activeIndex ? 'bg-teal' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
