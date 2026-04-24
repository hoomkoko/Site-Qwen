'use client';

import type { Dispatch, SetStateAction } from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutGrid, LayoutList, SearchX, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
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
  resultTitle: string;
  resultSubtitle: string;
  hasActiveFilters: boolean;
  activeFilterPills: ActiveFilterPill[];
  onClearAll: () => void;
  onRemoveLastFilter: (() => void) | null;
  onShowBestSellers: () => void;
  onShowCruises: () => void;
  isRefreshing: boolean;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string, title: string) => void;
  selectedCategories?: string[];
  viewMode: 'grid' | 'list';
  setViewMode: Dispatch<SetStateAction<'grid' | 'list'>>;
};

export function ToursResultsSection({
  tours,
  resultTitle,
  resultSubtitle,
  hasActiveFilters,
  activeFilterPills,
  onClearAll,
  onRemoveLastFilter,
  onShowBestSellers,
  onShowCruises,
  isRefreshing,
  formatPrice,
  onVideoClick,
  selectedCategories = [],
  viewMode,
  setViewMode,
}: ToursResultsSectionProps) {
  const showActiveFilterStrip = hasActiveFilters && activeFilterPills.length > 0;
  const showPromo = tours.length >= 2;

  const promoCard = (className?: string) => (
    <Card
      className={cn(
        'tours-promo-card',
        'relative overflow-hidden rounded-[28px] border-white/10 bg-[linear-gradient(135deg,#0f2742_0%,#173856_56%,#255e7c_100%)] text-white shadow-[0_16px_40px_rgba(15,42,74,0.14)]',
        className
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.14),transparent_42%)]" />
      <div className="absolute inset-y-0 right-0 w-[34%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),transparent_62%)]" />
      <div className="relative">
        <CardHeader className="gap-2.5 px-5 pt-5 pb-0 sm:px-6">
          <Badge
            variant="secondary"
            className="w-fit rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[0.66rem] tracking-[0.16em] text-white uppercase"
          >
            SeaLand Club Exclusive
          </Badge>
          <CardTitle className="max-w-[36rem] text-[1.24rem] leading-[1.15] tracking-[-0.03em] text-balance text-white sm:text-[1.5rem]">
            Bundle your Istanbul highlights into one quieter itinerary.
          </CardTitle>
          <CardDescription className="max-w-[34rem] text-sm leading-6 text-pretty text-white/78">
            Pair a cruise, city stop, and transfer in one polished package with less booking
            friction and stronger combined value.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 pt-4 pb-0 sm:px-6">
          <div className="flex flex-wrap gap-2">
            <Badge className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-[0.72rem] font-medium text-white">
              <Sparkles aria-hidden="true" className="size-3.5" />
              Flexible bundles
            </Badge>
            <Badge className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-[0.72rem] font-medium text-white">
              <Sparkles aria-hidden="true" className="size-3.5" />
              Better combined pricing
            </Badge>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-sm leading-6 text-white/72">
            Designed for travelers pairing cruises, city routes, and private charters in one
            smoother day.
          </p>
          <Button
            asChild
            variant="secondary"
            pill
            className="text-navy-mid shrink-0 bg-white px-5 hover:bg-white/94"
          >
            <Link href="/packages">
              Build Package
              <ArrowRight aria-hidden="true" data-icon="inline-end" />
            </Link>
          </Button>
        </CardFooter>
      </div>
    </Card>
  );

  return (
    <section className="tours-results" aria-busy={isRefreshing}>
      <div className="tours-results__inner sl-container sl-container--catalog pt-5 pb-20 md:pb-24">
        {/* ── Results header ── */}
        <div className="tours-results__top mb-4 flex flex-col gap-2">
          <div className="tours-results__header flex items-start justify-between gap-4">
            <div className="tours-results__copy flex min-w-0 flex-col gap-0.5">
              <h2 className="text-foreground text-[1.05rem] font-semibold tracking-[-0.02em]">
                {resultTitle}
              </h2>
              {resultSubtitle && (
                <p className="text-muted-foreground max-w-[42rem] text-[0.78rem] leading-5 text-pretty">
                  {resultSubtitle}
                </p>
              )}
            </div>

            <div className="tours-results__actions flex shrink-0 items-center gap-2">
              {isRefreshing && <span className="text-muted-foreground text-xs">Refreshing…</span>}
              {tours.length > 0 && (
                <div className="tours-view-toggle" role="group" aria-label="View mode">
                  <button
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      'tours-view-toggle__btn',
                      viewMode === 'grid' && 'tours-view-toggle__btn--active'
                    )}
                  >
                    <LayoutGrid aria-hidden="true" size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                    className={cn(
                      'tours-view-toggle__btn',
                      viewMode === 'list' && 'tours-view-toggle__btn--active'
                    )}
                  >
                    <LayoutList aria-hidden="true" size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {showActiveFilterStrip ? (
            <div className="tours-results__filters flex flex-wrap items-center gap-1.5">
              {activeFilterPills.map((pill) => (
                <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
              ))}
              <button
                type="button"
                onClick={onClearAll}
                className="text-muted-foreground hover:text-foreground ml-1 text-[0.72rem] font-semibold transition-colors"
              >
                Clear all
              </button>
            </div>
          ) : null}
        </div>

        {/* ── Tour grid / empty state ── */}
        {tours.length === 0 ? (
          <Card className="border-border/70 bg-card/96 shadow-card rounded-[32px] text-center">
            <CardHeader className="items-center gap-5 px-6 pt-12 sm:px-10">
              <div className="bg-primary/8 text-primary border-primary/10 flex size-[76px] items-center justify-center rounded-full border">
                <SearchX size={34} aria-hidden="true" />
              </div>
              <div className="flex flex-col items-center gap-2">
                <Badge
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-[0.66rem] tracking-[0.16em] uppercase"
                >
                  No Matching Routes
                </Badge>
                <CardTitle className="text-foreground max-w-[28rem] text-[1.7rem] tracking-[-0.03em] text-balance">
                  No tours match these filters right now.
                </CardTitle>
                <CardDescription className="text-muted-foreground max-w-[30rem] text-base leading-7 text-pretty">
                  Clear your filters or jump back into best sellers and cruise-led experiences to
                  reopen the catalog quickly.
                </CardDescription>
              </div>
            </CardHeader>
            <CardFooter className="flex flex-wrap justify-center gap-3 px-6 py-10 sm:px-10">
              <Button type="button" onClick={onClearAll} pill className="px-5">
                Clear all filters
              </Button>
              {onRemoveLastFilter ? (
                <Button type="button" onClick={onRemoveLastFilter} variant="outline" pill>
                  Remove last filter
                </Button>
              ) : null}
              <Button type="button" onClick={onShowBestSellers} variant="ghost" pill>
                Show best sellers
              </Button>
              <Button type="button" onClick={onShowCruises} variant="ghost" pill>
                Show all cruises
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <div className="flex flex-col gap-5">
            {showPromo ? <div className="tours-results__promo w-full">{promoCard()}</div> : null}

            <div
              className={
                viewMode === 'list'
                  ? 'flex flex-col gap-2'
                  : 'grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4'
              }
            >
              {tours.map((tour, index) => (
                <div key={tour.id} className={viewMode === 'grid' ? 'h-full' : undefined}>
                  <TourCard
                    tour={tour}
                    formatPrice={formatPrice}
                    onVideoClick={onVideoClick}
                    imagePriority={index < 4}
                    selectedCategories={selectedCategories}
                    viewMode={viewMode}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
