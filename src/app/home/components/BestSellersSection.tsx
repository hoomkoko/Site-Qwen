'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import type { HomeTour } from '../types';
import { ExperienceCard } from './ExperienceCard';

interface BestSellersSectionProps {
  tours: HomeTour[];
}

export function BestSellersSection({ tours }: BestSellersSectionProps) {
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  if (!tours.length) return null;

  return (
    <section
      className="home-section home-section--featured home-surface-white py-(--section-py)"
      aria-label={t('best_sellers_title')}
    >
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div className="home-section__header mb-8 flex items-end justify-between gap-4">
          <div>
            <span className="home-eyebrow bg-teal-wash text-marine inline-flex items-center rounded-full px-3 py-1 font-sans text-[0.7rem] font-bold tracking-[0.06em] uppercase">
              {t('best_sellers_badge')}
            </span>
            <h2 className="home-section__title mt-2 mb-0 text-[clamp(1.45rem,2.9vw,2.35rem)]">
              {t('best_sellers_title')}
            </h2>
          </div>
          <Link
            href="/tours"
            className="home-section__link text-navy-mid hover:border-teal hover:bg-teal-wash inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 font-sans text-sm font-bold no-underline transition-[transform,shadow,background] duration-150 hover:-translate-y-px hover:shadow-md"
          >
            {t('best_sellers_browse')}
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="home-experience-grid grid grid-cols-4 gap-4 max-[480px]:grid-cols-1 max-lg:grid-cols-3 max-md:grid-cols-2">
          {tours.map((tour) => (
            <ExperienceCard key={tour.id} tour={tour} formatPrice={formatPrice} />
          ))}
        </div>
      </div>
    </section>
  );
}
