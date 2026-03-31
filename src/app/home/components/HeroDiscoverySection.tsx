'use client';

import { RefObject } from 'react';
import { MapPin, Search } from 'lucide-react';
import { HeroMediaSlider } from './HeroMediaSlider';

interface HeroDiscoverySectionProps {
  images: string[];
  currentSlide: number;
  visibleIndexes: number[];
  query: string;
  setQuery: (value: string) => void;
  onSubmitSearch: () => void;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  heading: string;
  searchRef: RefObject<HTMLDivElement | null>;
}

export function HeroDiscoverySection({
  images,
  currentSlide,
  visibleIndexes,
  query,
  setQuery,
  onSubmitSearch,
  onInputKeyDown,
  heading,
  searchRef,
}: HeroDiscoverySectionProps) {
  return (
    <section className="home-hero" aria-label="Hero discovery search">
      <HeroMediaSlider images={images} currentSlide={currentSlide} visibleIndexes={visibleIndexes} />
      <div className="home-hero__overlay" />

      <div className="home-hero__content container">
        <h1 className="home-hero__title" dangerouslySetInnerHTML={{ __html: heading }} />

        <div ref={searchRef} className="home-hero__pill-search">
          <div className="home-hero__pill-input-wrap">
            <MapPin size={18} className="home-hero__pill-icon" />
            <input
              type="text"
              className="home-hero__pill-input"
              placeholder="Where to?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKeyDown}
              aria-label="Search destinations and tours"
            />
          </div>
          <button
            type="button"
            className="home-hero__pill-btn"
            onClick={onSubmitSearch}
            aria-label="Search"
          >
            <Search size={16} />
            Search
          </button>
        </div>
      </div>
    </section>
  );
}
