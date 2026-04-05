import { Skeleton } from '@/components/ui/skeleton';

const FILTER_WIDTHS = ['7.5rem', '7rem', '7rem', '9rem'];
const ACTIVE_FILTER_WIDTHS = ['7rem', '8.5rem', '6.75rem'];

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
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading tours…</span>

      <div className="h-[var(--site-header-offset)]" />

      <div className="border-border/60 bg-background/88 sticky top-[var(--site-header-offset)] z-[200] border-b py-3 backdrop-blur-xl">
        <div className="sl-container sl-container--catalog">
          <div className="flex flex-wrap items-center gap-2.5">
            {FILTER_WIDTHS.map((width) => (
              <FilterChipSkeleton key={width} width={width} />
            ))}
            <Skeleton className="bg-border h-7 w-px shrink-0 rounded-none" />
            <Skeleton className="border-border/70 bg-card h-[2.35rem] min-w-[16rem] flex-1 rounded-full border" />
            <Skeleton className="border-border/70 bg-card h-[2.35rem] w-28 rounded-full border" />
          </div>
        </div>
      </div>

      <section className="sl-container sl-container--catalog pt-5 pb-20 md:pb-24">
        <div className="mb-6 flex flex-col gap-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-2">
              <Skeleton className="bg-muted h-5 w-44 rounded-full" />
              <Skeleton className="bg-muted h-8 w-56 rounded-full" />
              <Skeleton className="bg-muted/70 h-4 w-72 rounded-full" />
            </div>
            <div className="w-full sm:max-w-[250px]">
              <Skeleton className="bg-muted/70 mb-2 h-4 w-12 rounded-full" />
              <Skeleton className="border-border/70 bg-card h-11 rounded-full border" />
            </div>
          </div>
          <div className="border-border/70 bg-card/96 flex flex-col gap-4 rounded-[28px] border p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-2">
                <Skeleton className="bg-muted h-5 w-28 rounded-full" />
                <Skeleton className="bg-muted/70 h-4 w-60 rounded-full" />
              </div>
              <Skeleton className="bg-muted h-10 w-28 rounded-full" />
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIVE_FILTER_WIDTHS.map((width) => (
                <FilterChipSkeleton key={width} width={width} />
              ))}
            </div>
          </div>
        </div>

        <div className="mb-6 overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(135deg,#0f2742_0%,#163652_54%,#245674_100%)] px-6 py-6">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-36 rounded-full bg-white/18" />
            <Skeleton className="h-7 w-[min(28rem,85%)] rounded-full bg-white/24" />
            <Skeleton className="h-4 w-[min(24rem,72%)] rounded-full bg-white/16" />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-8 w-32 rounded-full bg-white/14" />
              <Skeleton className="h-8 w-36 rounded-full bg-white/14" />
            </div>
            <Skeleton className="h-11 w-36 rounded-full bg-white/82" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <TourCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
