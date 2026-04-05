import Link from 'next/link';
import { ArrowRight, SearchX, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ListingTour } from '../ToursPageClient';
import { FilterPill } from './FilterPill';
import { TourCard } from './TourCard';

type ActiveFilterPill = {
  key: string;
  label: string;
  onRemove: () => void;
};

type ToursResultsSectionProps = {
  tours: ListingTour[];
  resultLabel: string;
  hasActiveFilters: boolean;
  activeFilterPills: ActiveFilterPill[];
  onClearAll: () => void;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string) => void;
};

export function ToursResultsSection({
  tours,
  hasActiveFilters,
  activeFilterPills,
  onClearAll,
  formatPrice,
  onVideoClick,
}: ToursResultsSectionProps) {
  const showActiveFilterStrip = hasActiveFilters && activeFilterPills.length > 0;
  const xlRemainder = tours.length % 4;

  const getGridItemClassName = (index: number) => {
    if (xlRemainder === 1 && index === tours.length - 1) {
      return 'xl:col-span-4 xl:mx-auto xl:w-full xl:max-w-sm';
    }

    if (xlRemainder === 2 && index >= tours.length - 2) {
      return 'xl:col-span-2';
    }

    return '';
  };

  return (
    <section>
      <div className="container pt-4 pb-14 md:pb-16">
        {tours.length > 0 && showActiveFilterStrip ? (
          <div className="border-border/70 mb-6 flex flex-col gap-3 border-y py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-[0.72rem] font-bold tracking-[0.18em] uppercase">
                Active filters
              </span>
              {activeFilterPills.map((pill) => (
                <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
              ))}
            </div>
            <Button
              type="button"
              onClick={onClearAll}
              variant="ghost"
              pill
              className="text-muted-foreground hover:text-foreground w-fit px-0 text-sm font-semibold hover:bg-transparent"
            >
              Clear all filters
            </Button>
          </div>
        ) : null}

        {tours.length === 0 ? (
          <div className="border-border/70 bg-background/92 shadow-card rounded-[32px] border px-6 py-14 text-center sm:px-10">
            <div className="mx-auto mb-6 flex size-[88px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_top,rgba(48,156,199,0.22),rgba(240,249,255,0.9))]">
              <SearchX size={40} aria-hidden="true" className="text-primary" />
            </div>
            <h3 className="text-foreground mb-2 text-[1.7rem] font-semibold tracking-[-0.03em]">
              No tours match your filters
            </h3>
            <p className="text-muted-foreground mx-auto mb-7 max-w-[420px] text-base leading-7">
              Broaden the search a little and the catalog will open back up with more cruise,
              culture, and private charter options.
            </p>
            {showActiveFilterStrip ? (
              <div className="mb-7 flex flex-wrap justify-center gap-2">
                {activeFilterPills.map((pill) => (
                  <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
                ))}
              </div>
            ) : null}
            <Button type="button" onClick={onClearAll} pill className="px-5">
              Clear all filters
            </Button>
          </div>
        ) : (
          <>
            <div className="relative mb-8 overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(135deg,#102846_0%,#17385a_52%,#275e80_100%)] px-5 py-5 text-white shadow-[0_20px_48px_rgba(15,42,74,0.18)] sm:px-6">
              <div className="absolute inset-y-0 right-0 w-[42%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1),transparent_62%)]" />
              <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="max-w-xl">
                  <Badge
                    variant="secondary"
                    className="mb-3 w-fit rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[0.66rem] tracking-[0.16em] text-white/88 uppercase backdrop-blur-sm"
                  >
                    SeaLand Club Exclusive
                  </Badge>
                  <h2 className="max-w-lg text-[1.15rem] font-semibold tracking-[-0.03em] text-balance text-white sm:text-[1.4rem]">
                    Build an Istanbul itinerary that feels private, polished, and easy to book.
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-white/72">
                    Pair cruises, city moments, and transfers into one cleaner package with better
                    value and less planning friction.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.82rem] text-white/78">
                    <span className="inline-flex items-center gap-2">
                      <Sparkles aria-hidden="true" className="size-3.5 text-white/90" />
                      Flexible bundles
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Sparkles aria-hidden="true" className="text-sunset size-3.5" />
                      Better combined pricing
                    </span>
                  </div>
                </div>

                <Button
                  asChild
                  variant="secondary"
                  size="default"
                  pill
                  className="text-navy-mid shrink-0 bg-white px-5 shadow-[0_10px_24px_rgba(255,255,255,0.14)] hover:bg-white/94"
                >
                  <Link href="/packages">
                    Build Package
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {tours.map((tour, index) => (
                <div key={tour.id} className={getGridItemClassName(index)}>
                  <TourCard tour={tour} formatPrice={formatPrice} onVideoClick={onVideoClick} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
