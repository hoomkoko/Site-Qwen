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
  resultLabel,
  hasActiveFilters,
  activeFilterPills,
  onClearAll,
  formatPrice,
  onVideoClick,
}: ToursResultsSectionProps) {
  const showActiveFilterStrip = hasActiveFilters && activeFilterPills.length > 0;

  return (
    <section>
      <div className="container pt-6 pb-8">
        <p aria-live="polite" className="text-muted-foreground mb-4 text-sm font-medium">
          <span className="text-foreground font-semibold">{tours.length}</span> {resultLabel}
        </p>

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
            <div className="bg-navy relative mb-6 overflow-hidden rounded-[28px] px-5 py-5 text-white shadow-lg sm:px-6">
              <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(92,186,217,0.46),transparent_55%)]" />
              <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="max-w-2xl">
                  <Badge variant="dark" className="mb-2 w-fit border border-white/10 px-3 py-1">
                    SeaLand Club Exclusive
                  </Badge>
                  <h2 className="text-xl font-semibold tracking-[-0.03em] text-balance sm:text-[1.45rem]">
                    Bundle your Istanbul highlights into one smarter itinerary.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-white/78">
                    Pair a cruise, city stop, and private transfer with fewer booking decisions and
                    better package value.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/72">
                    <span className="inline-flex items-center gap-2">
                      <Sparkles aria-hidden="true" className="text-teal-light size-4" />
                      Flexible bundles
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Sparkles aria-hidden="true" className="text-sunset size-4" />
                      Better combined pricing
                    </span>
                  </div>
                </div>

                <Button
                  asChild
                  variant="secondary"
                  size="default"
                  pill
                  className="text-navy-mid shrink-0 bg-white hover:bg-white/92"
                >
                  <Link href="/packages">
                    Build Package
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {tours.map((tour) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  formatPrice={formatPrice}
                  onVideoClick={onVideoClick}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
