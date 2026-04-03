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
    <div
      className="w-full max-w-xl rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur-sm md:p-6"
      role="search"
      aria-label="Homepage discovery search"
    >
      <label
        htmlFor="home-search-input"
        className="font-ui text-foreground mb-2 block text-lg font-bold"
      >
        Where to?
      </label>
      <div className="flex items-center gap-2">
        <input
          id="home-search-input"
          className="border-border text-foreground placeholder:text-muted-foreground focus:border-marine focus:ring-marine/20 flex-1 rounded-xl border bg-white px-4 py-2.5 text-sm transition-colors outline-none focus:ring-2"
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
          aria-activedescendant={
            open && activeIndex >= 0 ? `search-option-${activeIndex}` : undefined
          }
        />
        <button
          type="button"
          className="bg-marine inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition-opacity hover:opacity-90"
          aria-label="Search experiences"
          onClick={onSubmit}
        >
          <Search size={18} />
        </button>
      </div>

      {open && (
        <div id="home-search-dropdown" className="mt-2">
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
