'use client';

import Image from 'next/image';
import { Compass, ShieldCheck, Sparkles, Star, TicketCheck } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import type { HomeReview } from '../types';

interface PremiumLandingBlocksProps {
  heroImages: string[];
  avgRating: number;
  reviewsTotal: number;
  featuredReviews: HomeReview[];
}

const highlights = [
  {
    icon: Compass,
    title: 'Local Curated Routes',
    description: 'Private and small-group routes designed by Istanbul-based captains and hosts.',
  },
  {
    icon: ShieldCheck,
    title: 'Flexible Booking Protection',
    description: 'Reserve now and adjust plans later with transparent cancellation policies.',
  },
  {
    icon: TicketCheck,
    title: 'Verified Guest Experiences',
    description: 'Only completed bookings can publish reviews, ratings, and photo feedback.',
  },
];

const faqs = [
  {
    q: 'Can I reserve now and confirm details later?',
    a: 'Yes. Most SeaLand experiences support reserve-now workflows with clear confirmation windows and support follow-up.',
  },
  {
    q: 'Are transfers and meeting points included?',
    a: 'Each listing clearly states transfer options and exact meeting points. You can also confirm with support before checkout.',
  },
  {
    q: 'How do I know reviews are authentic?',
    a: 'Reviews are connected to completed bookings and moderated for quality, so ratings reflect real traveler experiences.',
  },
  {
    q: 'Do you support large private groups?',
    a: 'Absolutely. We handle private events, incentives, and custom itineraries with flexible capacity planning.',
  },
];

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function PremiumLandingBlocks({
  heroImages,
  avgRating,
  reviewsTotal,
  featuredReviews,
}: PremiumLandingBlocksProps) {
  const reviews = featuredReviews.slice(0, 3);
  const heroImage = heroImages[0] || '/images/1.jpg';

  return (
    <>
      <section className="container mx-auto grid max-w-max gap-8 px-8 py-14 md:grid-cols-[1.1fr_1fr] md:items-center">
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

      <section className="container mx-auto max-w-max px-8 py-6">
        <div className="mb-6 flex items-center gap-2">
          <Sparkles className="size-5 text-teal-600" />
          <h3 className="text-2xl font-bold text-slate-900">Why travelers book with SeaLand</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {highlights.map((item) => (
            <Card key={item.title} className="rounded-2xl border-slate-200">
              <CardContent className="space-y-3 p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <item.icon className="size-5" />
                </span>
                <h4 className="text-lg font-semibold text-slate-900">{item.title}</h4>
                <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="container mx-auto max-w-max px-8 py-10">
        <h3 className="mb-6 text-2xl font-bold text-slate-900">Traveler feedback</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {reviews.map((review) => (
            <Card key={review.id} className="rounded-2xl border-slate-200">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarImage src={review.image || undefined} alt={review.userName} />
                      <AvatarFallback>{initials(review.userName || 'Guest')}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {review.userName || 'Guest'}
                      </p>
                      <p className="text-xs text-slate-500">{review.tourTitle}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <Star className="size-3.5 fill-amber-500 text-amber-500" /> {review.rating}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-slate-600">
                  {review.comment ||
                    'Amazing organization and smooth communication from start to finish.'}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="container mx-auto max-w-245 px-8 py-10">
        <h3 className="mb-4 text-center text-2xl font-bold text-slate-900">
          Frequently asked questions
        </h3>
        <p className="mx-auto mb-8 max-w-2xl text-center text-sm text-slate-600">
          Quick answers before you book. Need help with a custom plan? Our team can assist in
          minutes.
        </p>
        <Accordion
          type="single"
          collapsible
          className="rounded-2xl border border-slate-200 bg-white px-5"
        >
          {faqs.map((faq, idx) => (
            <AccordionItem key={faq.q} value={`faq-${idx}`}>
              <AccordionTrigger className="text-left text-base font-semibold text-slate-800">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </>
  );
}
