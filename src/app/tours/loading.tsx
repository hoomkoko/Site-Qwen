import { Skeleton } from '@/components/ui/skeleton';

const FILTER_WIDTHS = ['7.5rem', '7rem', '7rem', '9rem'];

function FilterChipSkeleton({ width }: { width: string }) {
  return (
    <Skeleton
      className="h-[2.35rem] rounded-full border border-slate-200 bg-white/90 shadow-[0_4px_14px_rgba(15,23,42,0.04)]"
      style={{ width }}
    />
  );
}

function TourCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
      <Skeleton className="h-[220px] rounded-none bg-[linear-gradient(135deg,#dbeafe_0%,#e2e8f0_45%,#f8fafc_100%)]" />
      <div className="flex flex-col gap-3 px-4 pt-4 pb-5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <Skeleton className="h-3 w-24 rounded-full bg-slate-200" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-[82%] rounded-full bg-slate-200" />
          <Skeleton className="h-4 w-[58%] rounded-full bg-slate-200" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-20 rounded-full bg-slate-100" />
          <Skeleton className="h-3 w-24 rounded-full bg-slate-100" />
        </div>
        <div className="flex items-end justify-between pt-2">
          <Skeleton className="h-4 w-24 rounded-full bg-slate-100" />
          <div className="flex flex-col gap-2 text-right">
            <Skeleton className="ml-auto h-3 w-12 rounded-full bg-slate-100" />
            <Skeleton className="ml-auto h-5 w-20 rounded-full bg-slate-200" />
          </div>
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

      <div className="sticky top-[var(--site-header-offset)] z-[200] border-b border-slate-200 bg-white/95 py-2.5 backdrop-blur-sm">
        <div className="container">
          <div className="flex flex-wrap items-center gap-2.5">
            {FILTER_WIDTHS.map((width) => (
              <FilterChipSkeleton key={width} width={width} />
            ))}
            <Skeleton className="h-7 w-px shrink-0 rounded-none bg-slate-200" />
            <Skeleton className="h-[2.35rem] min-w-[16rem] flex-1 rounded-full border border-slate-200 bg-slate-50" />
            <Skeleton className="ml-auto h-[2.35rem] w-[8.25rem] rounded-full border border-slate-200 bg-slate-50" />
          </div>
        </div>
      </div>

      <section className="container pt-8 pb-16">
        <Skeleton className="mb-6 h-4 w-28 rounded-full bg-slate-200" />

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(135deg,#12324a_0%,#0f766e_100%)] px-6 py-5">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-32 rounded-full bg-white/25" />
            <Skeleton className="h-5 w-64 rounded-full bg-white/35" />
            <Skeleton className="h-3 w-56 rounded-full bg-white/20" />
          </div>
          <Skeleton className="h-11 w-36 rounded-full bg-white/85" />
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <TourCardSkeleton key={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
