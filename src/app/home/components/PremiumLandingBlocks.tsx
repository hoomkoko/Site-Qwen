'use client';

import Image from 'next/image';
import { Star } from 'lucide-react';
import Link from 'next/link';

interface PremiumLandingBlocksProps {
  heroImages: string[];
  avgRating: number;
  reviewsTotal: number;
}

export function PremiumLandingBlocks({
  heroImages,
  avgRating,
  reviewsTotal,
}: PremiumLandingBlocksProps) {
  const heroImage = heroImages[0] || '/images/1.jpg';

  return (
    <section className="container mx-auto grid max-w-max gap-8 px-8 pt-12 pb-6 md:grid-cols-[1.1fr_1fr] md:items-center">
      <div className="space-y-5">
        <span className="inline-block rounded-full bg-teal-100 px-4 py-1.5 text-teal-800 font-semibold text-sm tracking-wide">New Season Picks</span>
        <h2 className="text-4xl leading-tight font-bold text-slate-900 md:text-5xl">
          Premium Istanbul experiences with a concierge-level booking flow.
        </h2>
        <p className="max-w-xl text-base leading-relaxed text-slate-600">
          Discover curated Bosphorus cruises, guided city stories, and seamless trip planning in
          one place.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/tours" legacyBehavior>
            <a className="inline-flex items-center rounded-full bg-teal-600 px-6 py-2 text-white font-semibold text-base shadow transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-400">
              Explore Experiences
            </a>
          </Link>
          <Link href="/contact" legacyBehavior>
            <a className="inline-flex items-center rounded-full border border-teal-600 px-6 py-2 text-teal-700 font-semibold text-base bg-white shadow transition hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-400">
              Plan a Private Group
            </a>
          </Link>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold">{avgRating.toFixed(1)}</span>
          <span className="text-slate-500">
            from {reviewsTotal.toLocaleString()} verified reviews
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white/90 shadow-xl">
        <div className="p-3">
          <div className="relative aspect-4/3 overflow-hidden rounded-2xl">
            <Image
              src={heroImage}
              alt="SeaLand featured experience"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        </div>
      </div>
    </section>
  );
}
