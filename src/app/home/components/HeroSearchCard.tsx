'use client';

import { Search } from 'lucide-react';
import { SearchAutocomplete } from './SearchAutocomplete';
import type { HomeSearchSuggestion } from '../types';

interface HeroSearchCardProps {
  query: string;
  open: boolean;
  activeIndex: number;
  suggestions: HomeSearchSuggestion[];
  setQuery: (value: string) => void;
  setOpen: (open: boolean) => void;
  setActiveIndex: (index: number) => void;
  onSubmit: () => void;
  onPick: (suggestion: HomeSearchSuggestion) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}

export function HeroSearchCard({
  query,
  open,
  activeIndex,
  suggestions,
  setQuery,
  setOpen,
  setActiveIndex,
  onSubmit,
  onPick,
  onKeyDown,
}: HeroSearchCardProps) {
  return (
    <div className="home-search" role="search" aria-label="Homepage discovery search">
      <label htmlFor="home-search-input" className="home-search__label">
        Where to?
      </label>
      <div className="home-search__row">
        <input
          id="home-search-input"
          className="home-search__input"
          type="text"
          role="combobox"
          value={query}
          placeholder="Destination, cruise, dinner, private yacht..."
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls="home-search-dropdown"
          aria-activedescendant={open && activeIndex >= 0 ? `search-option-${activeIndex}` : undefined}
        />
        <button type="button" className="home-search__submit" aria-label="Search experiences" onClick={onSubmit}>
          <Search size={18} />
        </button>
      </div>

      {open && (
        <div id="home-search-dropdown">
          <SearchAutocomplete
            suggestions={suggestions}
            activeIndex={activeIndex}
            query={query}
            onHover={setActiveIndex}
            onPick={onPick}
            onSearchAll={onSubmit}
          />
        </div>
      )}
    </div>
  );
}
