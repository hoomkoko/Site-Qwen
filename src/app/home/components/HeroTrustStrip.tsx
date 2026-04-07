import { Calendar, Shield, Star, Zap } from 'lucide-react';

interface HeroTrustStripProps {
  avgRating: number;
  reviewsTotal: number;
}

const trustItems = [
  {
    key: 'instant-confirmation',
    icon: Zap,
    label: 'Instant confirmation',
    className: 'bg-teal-50 text-teal-700',
  },
  {
    key: 'flexible-cancellation',
    icon: Calendar,
    label: 'Flexible cancellation',
    className: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'licensed-operator',
    icon: Shield,
    label: 'TURSAB-authorized local experts',
    className: 'bg-sky-50 text-sky-700',
  },
] as const;

export function HeroTrustStrip({ avgRating, reviewsTotal }: HeroTrustStripProps) {
  const ratingLabel = `${avgRating.toFixed(1)} out of 5 traveler rating based on ${reviewsTotal.toLocaleString()} verified reviews`;

  return (
    <section className="relative z-10 -mt-5 pb-1" aria-label="Booking confidence highlights">
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <div
          className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/80 bg-white/92 px-2.5 py-2 shadow-[0_18px_44px_rgba(8,27,48,0.10)] backdrop-blur"
          role="list"
        >
          <div
            role="listitem"
            aria-label={ratingLabel}
            title={ratingLabel}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1.5 text-[0.78rem] font-semibold text-white"
          >
            <Star size={13} fill="currentColor" />
            <span>{avgRating.toFixed(1)}</span>
          </div>

          {trustItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.key}
                role="listitem"
                aria-label={item.label}
                title={item.label}
                className={`inline-flex size-9 items-center justify-center rounded-full border border-slate-200/80 shadow-sm ${item.className}`}
              >
                <Icon size={15} />
                <span className="sr-only">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
