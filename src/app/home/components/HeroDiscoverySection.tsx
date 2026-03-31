'use client';

import { RefObject } from 'react';
import Link from 'next/link';
import { ArrowDown, Star } from 'lucide-react';
import { HeroMediaSlider } from './HeroMediaSlider';
import { HeroSearchCard } from './HeroSearchCard';
import type { HomeSearchSuggestion } from '../types';

interface HeroDiscoverySectionProps {
  images: string[];
  currentSlide: number;
  visibleIndexes: number[];
  query: string;
  open: boolean;
  activeIndex: number;
  suggestions: HomeSearchSuggestion[];
  setQuery: (value: string) => void;
  setOpen: (open: boolean) => void;
  setActiveIndex: (index: number) => void;
  onSubmitSearch: () => void;
  onPickSuggestion: (suggestion: HomeSearchSuggestion) => void;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  heading: string;
  subtitle: string;
  searchRef: RefObject<HTMLDivElement | null>;
}

export function HeroDiscoverySection({
  images,
  currentSlide,
  visibleIndexes,
  query,
  open,
  activeIndex,
  suggestions,
  setQuery,
  setOpen,
  setActiveIndex,
  onSubmitSearch,
  onPickSuggestion,
  onInputKeyDown,
  heading,
  subtitle,
  searchRef,
}: HeroDiscoverySectionProps) {
  return (
    <section className="home-hero" aria-label="Hero discovery search">
      <HeroMediaSlider images={images} currentSlide={currentSlide} visibleIndexes={visibleIndexes} />
      <div className="home-hero__overlay" />

      <div className="home-hero__content container">
        <span className="home-hero__eyebrow">SeaLand Marketplace</span>
        <h1 className="home-hero__title" dangerouslySetInnerHTML={{ __html: heading }} />
        <p className="home-hero__subtitle">{subtitle}</p>

        <div ref={searchRef}>
          <HeroSearchCard
            query={query}
            open={open}
            activeIndex={activeIndex}
            suggestions={suggestions}
            setQuery={setQuery}
            setOpen={setOpen}
            setActiveIndex={setActiveIndex}
            onSubmit={onSubmitSearch}
            onPick={onPickSuggestion}
            onKeyDown={onInputKeyDown}
          />
        </div>

        <div className="home-hero__cta-row">
          <Link href="/tours?q=sunset" className="home-hero__intent-chip">Sunset Cruises</Link>
          <Link href="/tours?q=yacht" className="home-hero__intent-chip">Private Yachts</Link>
          <Link href="/tours?q=city tour" className="home-hero__intent-chip">City Tours</Link>
        </div>

        <div className="home-hero__social-proof">
          <Star size={14} fill="currentColor" />
          <span>4.8 · Trusted by 12,000+ travelers</span>
        </div>
      </div>

      <button
        type="button"
        className="home-hero__scroll-cue"
        aria-label="Scroll to homepage sections"
        onClick={() => document.getElementById('home-intents')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      >
        Scroll
        <ArrowDown size={15} />
      </button>
    </section>
  );
}
