import { Fragment } from 'react';
import Link from 'next/link';
import { ArrowRight, SearchX, Sparkles } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { ListingTour } from '../ToursPageClient';
import { FilterPill } from './FilterPill';
import { SortSelector } from './SortSelector';
import { TourCard } from './TourCard';

type ActiveFilterPill = {
  key: string;
  label: string;
  onRemove: () => void;
};

type SortOption = {
  value: string;
  label: string;
};

type ToursResultsSectionProps = {
  tours: ListingTour[];
  resultEyebrow: string;
  resultContextLine: string | null;
  resultTitle: string;
  resultSubtitle: string;
  hasActiveFilters: boolean;
  activeFilterPills: ActiveFilterPill[];
  onClearAll: () => void;
  onRemoveLastFilter: (() => void) | null;
  onShowBestSellers: () => void;
  onShowCruises: () => void;
  isRefreshing: boolean;
  sortOptions: SortOption[];
  sortBy: string;
  setSortBy: (value: string) => void;
  formatPrice: (price: number) => string;
  onVideoClick: (url: string, title: string) => void;
};

export function ToursResultsSection({
  tours,
  resultEyebrow,
  resultContextLine,
  resultTitle,
  resultSubtitle,
  hasActiveFilters,
  activeFilterPills,
  onClearAll,
  onRemoveLastFilter,
  onShowBestSellers,
  onShowCruises,
  isRefreshing,
  sortOptions,
  sortBy,
  setSortBy,
  formatPrice,
  onVideoClick,
}: ToursResultsSectionProps) {
  const showActiveFilterStrip = hasActiveFilters && activeFilterPills.length > 0;
  const xlRemainder = tours.length % 3;
  const twoXlRemainder = tours.length % 4;
  const showMobilePromo = tours.length >= 2;
  const showXlPromo = tours.length >= 3;
  const showTwoXlPromo = tours.length >= 4;

  const getGridItemClassName = (index: number) => {
    const isLastItem = index === tours.length - 1;

    if (!isLastItem || tours.length < 7) {
      return '';
    }

    if (twoXlRemainder === 1) {
      return 'xl:col-span-3 xl:mx-auto xl:w-full xl:max-w-[23rem] 2xl:col-span-2 2xl:col-start-2 2xl:mx-auto 2xl:w-full 2xl:max-w-[20rem]';
    }

    if (xlRemainder === 1) {
      return 'xl:col-span-3 xl:mx-auto xl:w-full xl:max-w-[23rem]';
    }

    return '';
  };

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
        <div className="tours-results__top mb-6 flex flex-col gap-4">
          <div className="tours-results__header flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="tours-results__copy sl-section-header mb-0 max-w-[44rem]">
              <span className="sl-section-header__eyebrow">{resultEyebrow}</span>
              {resultContextLine ? (
                <p className="tours-results__context text-muted-foreground mb-2 text-[0.78rem] font-medium tracking-[0.02em]">
                  {resultContextLine}
                </p>
              ) : null}
              <h2 className="sl-section-header__title text-[1.45rem] text-balance sm:text-[1.72rem]">
                {resultTitle}
              </h2>
              <p className="sl-section-header__subtitle max-w-[40rem] text-sm leading-6 text-pretty sm:text-base">
                {resultSubtitle}
              </p>
            </div>

            <div className="tours-results__sort hidden w-full items-end gap-3 lg:flex lg:max-w-[360px] lg:justify-end">
              {isRefreshing ? (
                <Badge
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-[0.68rem] font-medium"
                >
                  Refreshing catalog...
                </Badge>
              ) : null}

              <div className="w-full max-w-[250px]">
                <Label className="text-muted-foreground mb-1.5 block text-[0.68rem] font-semibold tracking-[0.18em] uppercase">
                  Sort
                </Label>
                <SortSelector value={sortBy} onChange={setSortBy} options={sortOptions} />
              </div>
            </div>
          </div>

          {showActiveFilterStrip ? (
            <Card className="tours-results__filters border-border/70 bg-background/92 rounded-[24px] shadow-none">
              <CardContent className="flex flex-col gap-3 p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-full px-3 py-1 text-[0.66rem] tracking-[0.16em] uppercase"
                    >
                      Filtered View
                    </Badge>
                    <p className="text-muted-foreground text-sm">
                      Refine your shortlist or remove filters individually.
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={onClearAll}
                    variant="ghost"
                    pill
                    className="w-fit text-sm font-semibold"
                  >
                    Clear all filters
                  </Button>
                </div>

                <div className="sm:hidden">
                  <ScrollArea className="w-full whitespace-nowrap">
                    <div className="flex w-max gap-2 pr-4 pb-1">
                      {activeFilterPills.map((pill) => (
                        <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                <div className="hidden flex-wrap items-center gap-2 sm:flex">
                  {activeFilterPills.map((pill) => (
                    <FilterPill key={pill.key} label={pill.label} onRemove={pill.onRemove} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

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
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3 2xl:grid-cols-4">
              {tours.map((tour, index) => (
                <Fragment key={tour.id}>
                  <div className={getGridItemClassName(index)}>
                    <TourCard
                      tour={tour}
                      formatPrice={formatPrice}
                      onVideoClick={onVideoClick}
                      imagePriority={index < 4}
                    />
                  </div>
                  {showMobilePromo && index === 1 ? promoCard('md:col-span-2 xl:hidden') : null}
                  {showXlPromo && index === 2
                    ? promoCard('hidden xl:block 2xl:hidden xl:col-span-3')
                    : null}
                  {showTwoXlPromo && index === 3
                    ? promoCard('hidden 2xl:block 2xl:col-span-4')
                    : null}
                </Fragment>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
