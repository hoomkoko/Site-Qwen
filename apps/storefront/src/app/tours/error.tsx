'use client';

import Link from 'next/link';
import { AlertTriangle, RefreshCw } from 'lucide-react';

type ToursErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ToursError({ error, reset }: ToursErrorProps) {
  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-2xl rounded-[32px] border border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fcfc_100%)] p-8 text-center shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:p-10">
        <div className="from-teal-pale to-teal-wash mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br">
          <AlertTriangle size={34} aria-hidden="true" className="text-teal" />
        </div>

        <p className="mb-2 text-[0.72rem] font-bold tracking-[0.14em] text-slate-400 uppercase">
          Tours Listing Error
        </p>
        <h2 className="text-navy-mid mb-3 text-[1.8rem] leading-tight font-extrabold text-balance">
          We could not load the tours right now
        </h2>
        <p className="mx-auto mb-6 max-w-xl text-[0.98rem] leading-relaxed text-slate-500">
          Something went wrong while loading the listing. Try again and we will refresh the page
          state for you.
        </p>

        {error.digest && (
          <p className="mb-6 text-[0.8rem] font-medium text-slate-400">
            Error code: <span className="font-semibold text-slate-500">{error.digest}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="bg-teal hover:bg-teal/90 focus-visible:ring-teal/60 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[0.92rem] font-bold text-white transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/contact-us"
            className="focus-visible:ring-teal/60 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-[0.92rem] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Contact support
          </Link>
        </div>
      </div>
    </section>
  );
}
