import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, Clock3, Crown, Heart, Landmark, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';

const needCards = [
  {
    key: 'first-time',
    icon: Landmark,
    eyebrow: 'Start Here',
    title: 'First time in Istanbul',
    description: 'Landmark-rich days that cover the city essentials without the guesswork.',
    href: '/tours?q=istanbul city tour',
    accentClassName: 'bg-sky-50 text-sky-700',
  },
  {
    key: 'short-stay',
    icon: Clock3,
    eyebrow: 'Half-Day',
    title: 'Short stay plans',
    description: 'Easy wins for cruise stopovers, quick arrivals, and half-day windows.',
    href: '/tours?q=half day',
    accentClassName: 'bg-teal-50 text-teal-700',
  },
  {
    key: 'family',
    icon: Users,
    eyebrow: 'Relaxed Pace',
    title: 'Family friendly',
    description: 'Comfort-first itineraries with simple logistics and crowd-pleasing stops.',
    href: '/tours?q=family',
    accentClassName: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'couples',
    icon: Heart,
    eyebrow: 'Golden Hour',
    title: 'Couples, sunset, dinner',
    description: 'Romantic Bosphorus moments, dinner cruises, and evening-ready experiences.',
    href: '/tours?q=sunset dinner',
    accentClassName: 'bg-rose-50 text-rose-700',
  },
  {
    key: 'private-luxury',
    icon: Crown,
    eyebrow: 'Private',
    title: 'Private luxury',
    description: 'Yachts, premium hosting, and concierge-led moments for elevated trips.',
    href: '/tours?q=private yacht',
    accentClassName: 'bg-slate-100 text-slate-800',
  },
  {
    key: 'group-corporate',
    icon: BriefcaseBusiness,
    eyebrow: 'Tailored Planning',
    title: 'Group or corporate',
    description: 'Fast support for team outings, incentive trips, and custom private events.',
    href: '/contact-us',
    accentClassName: 'bg-violet-50 text-violet-700',
  },
] as const;

export function BrowseByNeedSection() {
  return (
    <section
      className="home-section home-section--intent home-surface-white py-(--section-py)"
      aria-label="Browse by travel need"
    >
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div className="home-section__copy mb-8 max-w-[42rem]">
          <span className="home-eyebrow bg-teal-wash text-marine inline-flex items-center rounded-full px-3 py-1 font-sans text-[0.7rem] font-bold tracking-[0.06em] uppercase">
            Browse By Need
          </span>
          <h2 className="home-section__title mt-3 mb-0 text-[clamp(1.45rem,2.9vw,2.35rem)]">
            Choose the kind of Istanbul day you want first.
          </h2>
          <p className="home-section__lede mt-3 mb-0 max-w-[56ch] text-[0.98rem] leading-7 text-slate-600">
            A faster way to narrow the catalog when you already know the mood, pace, or occasion you
            are planning around.
          </p>
        </div>

        <div className="home-need-grid grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {needCards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                key={card.key}
                href={card.href}
                className="home-need-card-link block no-underline"
              >
                <Card className="home-need-card group h-full rounded-[28px] border border-slate-200/80 bg-white/96 p-6 shadow-[0_18px_46px_rgba(8,27,48,0.06)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_24px_60px_rgba(8,27,48,0.10)]">
                  <span
                    className={`home-need-card__icon inline-flex size-12 items-center justify-center rounded-2xl ${card.accentClassName}`}
                  >
                    <Icon size={20} />
                  </span>
                  <div className="mt-5">
                    <p className="home-need-card__eyebrow text-marine mb-2 text-[0.72rem] font-bold tracking-[0.12em] uppercase">
                      {card.eyebrow}
                    </p>
                    <h3 className="home-need-card__title text-navy m-0 text-[1.16rem] leading-6 font-semibold">
                      {card.title}
                    </h3>
                    <p className="home-need-card__description mt-3 mb-0 text-sm leading-6 text-slate-600">
                      {card.description}
                    </p>
                  </div>
                  <div className="home-need-card__cta text-marine mt-6 inline-flex items-center gap-2 text-sm font-semibold">
                    Explore
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
