import Link from 'next/link';
import { ArrowRight, SearchX } from 'lucide-react';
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
    <section className="container pt-8 pb-16">
      <p aria-live="polite" className="mb-6 text-[0.9rem] font-semibold text-gray-400">
        <span>{tours.length}</span> {resultLabel}
      </p>

      {tours.length > 0 && showActiveFilterStrip && (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-4 shadow-[0_4px_18px_rgba(15,23,42,0.04)]">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <span className="text-[0.72rem] font-bold tracking-[0.08em] text-slate-400 uppercase">
              Active filters
            </span>
            {activeFilterPills.map((pill) => (
              <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
            ))}
          </div>
          <button
            type="button"
            onClick={onClearAll}
            className="focus-visible:ring-teal/60 inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-[0.85rem] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Clear all filters
          </button>
        </div>
      )}

      {tours.length === 0 ? (
        <div className="rounded-3xl border border-slate-100 bg-white p-16 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
          <div className="from-teal-pale to-teal-wash mx-auto mb-6 flex h-[88px] w-[88px] items-center justify-center rounded-full bg-gradient-to-br">
            <SearchX size={40} aria-hidden="true" className="text-teal" />
          </div>
          <h3 className="text-navy-mid mb-2 text-[1.5rem] font-bold text-pretty">
            No tours match your filters
          </h3>
          <p className="mx-auto mb-7 max-w-[380px] text-[0.95rem] leading-relaxed text-gray-500">
            Try broadening your search and explore what is available right now.
          </p>
          {showActiveFilterStrip && (
            <div className="mb-7 flex flex-wrap justify-center gap-2">
              {activeFilterPills.map((pill) => (
                <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onClearAll}
            className="bg-teal hover:bg-teal/90 focus-visible:ring-teal/60 rounded-full px-5 py-2.5 text-[0.95rem] font-semibold text-white transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <div className="from-navy-mid to-teal mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r px-6 py-5">
            <div>
              <p className="mb-1 text-[0.72rem] font-bold tracking-[0.08em] text-white/80 uppercase">
                SeaLand Club Exclusive
              </p>
              <p className="mb-0.5 text-[1.05rem] font-extrabold text-white">
                Build your own Istanbul package
              </p>
              <p className="text-[0.82rem] text-white/75">
                Mix and match tours and save more across your itinerary.
              </p>
            </div>
            <Link
              href="/packages"
              className="text-navy-mid focus-visible:ring-offset-teal inline-flex shrink-0 items-center gap-2 rounded-[25px] bg-white px-[1.4rem] py-[0.65rem] text-[0.88rem] font-extrabold no-underline shadow-[0_4px_12px_rgba(0,0,0,0.15)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Build Package
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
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
    </section>
  );
}
