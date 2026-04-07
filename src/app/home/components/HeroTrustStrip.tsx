import { Calendar, Shield, Star, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface HeroTrustStripProps {
  avgRating: number;
  reviewsTotal: number;
}

const trustItems = [
  {
    key: 'instant-confirmation',
    icon: Zap,
    title: 'Instant confirmation',
    description: 'Fast booking flow for high-intent experiences and top-selling departures.',
    iconClassName: 'bg-teal-50 text-teal-700',
  },
  {
    key: 'flexible-cancellation',
    icon: Calendar,
    title: 'Flexible cancellation',
    description: 'Most experiences support free cancellation up to 24 hours before start.',
    iconClassName: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'licensed-operator',
    icon: Shield,
    title: 'TURSAB-authorized local experts',
    description: 'Istanbul-based planners and licensed operators for dependable local guidance.',
    iconClassName: 'bg-sky-50 text-sky-700',
  },
] as const;

export function HeroTrustStrip({ avgRating, reviewsTotal }: HeroTrustStripProps) {
  return (
    <section className="relative z-10 -mt-8 pb-2" aria-label="Booking confidence highlights">
      <div className="container px-8 max-[480px]:px-4 max-md:px-5">
        <Card className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/95 shadow-[0_24px_60px_rgba(8,27,48,0.10)] backdrop-blur">
          <div className="grid divide-y divide-slate-200/80 md:grid-cols-4 md:divide-x md:divide-y-0">
            <div className="flex items-start gap-3 p-5 md:p-6">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
                <Star size={18} fill="currentColor" />
              </span>
              <div className="min-w-0">
                <p className="text-[0.95rem] font-semibold text-slate-900">
                  {avgRating.toFixed(1)}/5 traveler rating
                </p>
                <p className="mt-1 text-sm leading-5 text-slate-500">
                  {reviewsTotal.toLocaleString()}+ verified reviews from recent guests.
                </p>
              </div>
            </div>

            {trustItems.map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.key} className="flex items-start gap-3 p-5 md:p-6">
                  <span
                    className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${item.iconClassName}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.95rem] font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 text-sm leading-5 text-slate-500">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </section>
  );
}
