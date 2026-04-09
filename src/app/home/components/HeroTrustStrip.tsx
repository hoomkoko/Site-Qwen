import { Clock3, Shield, Star, Users } from 'lucide-react';

interface HeroTrustStripProps {
  avgRating: number;
  reviewsTotal: number;
}

export function HeroTrustStrip({ avgRating, reviewsTotal }: HeroTrustStripProps) {
  const trustItems = [
    {
      key: 'rating',
      icon: Star,
      label: `${avgRating.toFixed(1)} rating`,
      iconClassName: 'text-amber-500',
    },
    {
      key: 'reviews',
      icon: Users,
      label: `${reviewsTotal.toLocaleString()}+ reviews`,
      iconClassName: 'text-slate-500',
    },
    {
      key: 'instant-confirmation',
      icon: Clock3,
      label: 'Instant confirmation',
      iconClassName: 'text-slate-500',
    },
    {
      key: 'free-cancellation',
      icon: Shield,
      label: 'Free cancellation',
      iconClassName: 'text-slate-500',
    },
  ] as const;

  return (
    <section className="home-trust-strip relative z-10 -mt-px border-y border-slate-200/80 bg-white/98">
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div
          className="home-trust-strip__inner flex min-h-[4.1rem] flex-wrap items-center justify-center gap-x-5 gap-y-2 py-3 text-[0.92rem] text-slate-700 max-md:min-h-0 max-md:gap-x-4 max-md:py-2.5 max-md:text-[0.84rem]"
          role="list"
          aria-label="Booking confidence highlights"
        >
          {trustItems.map((item, index) => {
            const Icon = item.icon;

            return (
              <div key={item.key} className="contents">
                {index > 0 ? (
                  <span aria-hidden="true" className="hidden h-4 w-px bg-slate-300/80 md:block" />
                ) : null}
                <div
                  role="listitem"
                  className="home-trust-strip__item inline-flex items-center gap-2 whitespace-nowrap"
                  aria-label={item.label}
                >
                  <Icon
                    size={16}
                    className={item.iconClassName}
                    fill={item.key === 'rating' ? 'currentColor' : 'none'}
                  />
                  <span className={item.key === 'rating' ? 'font-semibold text-slate-800' : ''}>
                    {item.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
