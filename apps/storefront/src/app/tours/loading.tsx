import { Skeleton } from '@/components/ui/skeleton';

const FILTER_WIDTHS = ['7.5rem', '7rem', '7rem', '9rem'];
const ACTIVE_FILTER_WIDTHS = ['7rem', '8.5rem', '6.75rem'];
const QUICK_CHIP_WIDTHS = ['8.5rem', '8rem', '8.75rem', '7.75rem', '8rem'];

function FilterChipSkeleton({ width }: { width: string }) {
  return (
    <Skeleton
      className="border-border/70 bg-card h-[2.35rem] rounded-full border"
      style={{ width }}
    />
  );
}

function TourCardSkeleton() {
  return (
    <div className="border-border/70 bg-card overflow-hidden rounded-[24px] border shadow-sm">
      <Skeleton className="border-border/60 aspect-[4/3] rounded-none border-b" />
      <div className="flex flex-col gap-3 px-4 pt-4 pb-5">
        <div className="flex items-center gap-2">
          <Skeleton className="bg-muted h-2.5 w-2.5 rounded-full" />
          <Skeleton className="bg-muted h-3 w-24 rounded-full" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="bg-muted h-4 w-[82%] rounded-full" />
          <Skeleton className="bg-muted h-4 w-[58%] rounded-full" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="bg-muted/70 h-3 w-20 rounded-full" />
          <Skeleton className="bg-muted/70 h-3 w-24 rounded-full" />
        </div>
        <Skeleton className="bg-muted/70 h-4 w-full rounded-xl" />
        <div className="flex items-end justify-between gap-3 pt-2">
          <div className="flex flex-col gap-2">
            <Skeleton className="bg-muted/70 h-3 w-12 rounded-full" />
            <Skeleton className="bg-muted h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="bg-muted/70 h-10 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function ToursLoading() {
  return (
    <div className="tours-page--loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading tours...</span>

      <div className="site-header-spacer" />

      <section className="tours-discovery-header border-border/50 border-b bg-[linear-gradient(180deg,rgba(250,246,241,0.7)_0%,rgba(255,255,255,0.96)_72%)]">
        <div className="tours-discovery-header__inner sl-container sl-container--catalog py-6 sm:py-7">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Skeleton className="bg-muted/70 h-4 w-40 rounded-full" />
              <Skeleton className="bg-muted h-9 w-[min(30rem,88%)] rounded-full" />
              <Skeleton className="bg-muted/70 h-4 w-[min(36rem,92%)] rounded-full" />
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton
                  key={index}
                  className="bg-card border-border/60 h-8 w-32 rounded-full border"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="tours-toolbar site-header-sticky-offset border-border/60 bg-background/88 sticky z-[200] border-b py-3 backdrop-blur-xl">
        <div className="tours-toolbar__container sl-container sl-container--catalog">
          <div className="tours-toolbar__row flex flex-col gap-3">
            <div className="tours-toolbar__filters flex flex-wrap items-center gap-2.5">
              {FILTER_WIDTHS.map((width, index) => (
                <FilterChipSkeleton key={index} width={width} />
              ))}
              <Skeleton className="bg-border h-7 w-px shrink-0 rounded-none" />
              <Skeleton className="border-border/70 bg-card h-[2.75rem] min-w-[16rem] flex-1 rounded-full border" />
              <Skeleton className="border-border/70 bg-card h-[2.75rem] w-28 rounded-full border" />
            </div>
            <div className="tours-toolbar__quick-chips flex flex-wrap gap-2">
              {QUICK_CHIP_WIDTHS.map((width, index) => (
                <FilterChipSkeleton key={index} width={width} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <section className="tours-results sl-container sl-container--catalog pt-5 pb-20 md:pb-24">
        <div className="tours-results__top mb-6 flex flex-col gap-4">
          <div className="tours-results__header flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="tours-results__copy flex flex-col gap-2">
              <Skeleton className="bg-muted h-5 w-44 rounded-full" />
              <Skeleton className="bg-muted h-8 w-56 rounded-full" />
              <Skeleton className="bg-muted/70 h-4 w-72 rounded-full" />
            </div>
            <div className="tours-results__sort w-full sm:max-w-[250px]">
              <Skeleton className="bg-muted/70 mb-2 h-4 w-12 rounded-full" />
              <Skeleton className="border-border/70 bg-card h-11 rounded-full border" />
            </div>
          </div>
          <div className="tours-results__filters border-border/70 bg-card/96 flex flex-col gap-4 rounded-[28px] border p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-2">
                <Skeleton className="bg-muted h-5 w-28 rounded-full" />
                <Skeleton className="bg-muted/70 h-4 w-60 rounded-full" />
              </div>
              <Skeleton className="bg-muted h-10 w-28 rounded-full" />
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIVE_FILTER_WIDTHS.map((width, index) => (
                <FilterChipSkeleton key={index} width={width} />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <TourCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
