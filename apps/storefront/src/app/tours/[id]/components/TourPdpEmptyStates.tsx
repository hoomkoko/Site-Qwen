'use client';

import React from 'react';
import Link from 'next/link';
import { SearchX } from 'lucide-react';

interface TourPdpLoadingProps {
  message?: string;
}

export function TourPdpLoading({ message = 'Loading experience...' }: TourPdpLoadingProps) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <div className="border-marine/20 border-t-marine h-12 w-12 animate-spin rounded-full border-4" />
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

interface TourPdpNotFoundProps {
  title?: string;
  message?: string;
  browseLabel?: string;
}

export function TourPdpNotFound({
  title = 'Tour Not Found',
  message = "The tour you're looking for doesn't exist or has been removed.",
  browseLabel = 'Browse All Tours',
}: TourPdpNotFoundProps) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="bg-muted text-muted-foreground flex h-16 w-16 items-center justify-center rounded-full">
        <SearchX size={30} />
      </div>
      <h2 className="text-foreground text-2xl font-bold">{title}</h2>
      <p className="text-muted-foreground max-w-md">{message}</p>
      <Link
        href="/tours"
        className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 font-bold text-white transition-colors"
      >
        {browseLabel}
      </Link>
    </div>
  );
}
