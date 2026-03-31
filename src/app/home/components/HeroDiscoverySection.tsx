'use client';

import { RefObject } from 'react';
import { MapPin, Search } from 'lucide-react';
import { HeroMediaSlider } from './HeroMediaSlider';
import { SearchAutocomplete } from './SearchAutocomplete';
import type { HomeSearchSuggestion } from '../types';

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
  open: boolean;
  setOpen: (open: boolean) => void;
  suggestions: HomeSearchSuggestion[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onPick: (suggestion: HomeSearchSuggestion) => void;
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
  open,
  setOpen,
  suggestions,
  activeIndex,
  setActiveIndex,
  onPick,
}: HeroDiscoverySectionProps) {
  return (
    <section className="home-hero" aria-label="Hero discovery search">
      <HeroMediaSlider images={images} currentSlide={currentSlide} visibleIndexes={visibleIndexes} />
      <div className="home-hero__overlay" />

      <div className="home-hero__content container">
        <h1 className="home-hero__title" dangerouslySetInnerHTML={{ __html: heading }} />

        <div ref={searchRef} className="home-hero__search-wrap">
          <div className="home-hero__pill-search">
            <div className="home-hero__pill-input-wrap">
              <MapPin size={18} className="home-hero__pill-icon" />
              <input
                type="text"
                className="home-hero__pill-input"
                placeholder="Where to?"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                  setActiveIndex(-1);
                }}
                onFocus={() => {
                  if (query.trim().length >= 2) setOpen(true);
                }}
                onKeyDown={onInputKeyDown}
                aria-label="Search destinations and tours"
                aria-haspopup="listbox"
                aria-autocomplete="list"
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

          {open && (
            <div className="home-hero__pill-dropdown">
              <SearchAutocomplete
                suggestions={suggestions}
                activeIndex={activeIndex}
                query={query}
                onHover={setActiveIndex}
                onPick={onPick}
                onSearchAll={onSubmitSearch}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
