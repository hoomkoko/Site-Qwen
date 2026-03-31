'use client';

import Image from 'next/image';
import { ArrowRight, MapPin, Ticket } from 'lucide-react';
import type { HomeSearchSuggestion } from '../types';

interface SearchAutocompleteProps {
  suggestions: HomeSearchSuggestion[];
  activeIndex: number;
  query: string;
  onHover: (index: number) => void;
  onPick: (suggestion: HomeSearchSuggestion) => void;
  onSearchAll: () => void;
}

function highlightText(label: string, query: string) {
  if (!query.trim()) return label;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = label.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) => {
    const active = part.toLowerCase() === query.toLowerCase();
    if (!active) return <span key={`${part}-${idx}`}>{part}</span>;
    return (
      <mark key={`${part}-${idx}`} className="home-search__mark">
        {part}
      </mark>
    );
  });
}

export function SearchAutocomplete({
  suggestions,
  activeIndex,
  query,
  onHover,
  onPick,
  onSearchAll,
}: SearchAutocompleteProps) {
  if (!suggestions.length) {
    return (
      <div className="home-search__dropdown" role="listbox" aria-label="No suggestions">
        <div className="home-search__empty">No matches found. Try another keyword.</div>
      </div>
    );
  }

  return (
    <div className="home-search__dropdown" role="listbox" aria-label="Search suggestions">
      <div className="home-search__dropdown-header">Suggestions</div>
      {suggestions.map((suggestion, index) => (
        <button
          key={suggestion.id}
          id={`search-option-${index}`}
          type="button"
          className="home-search__suggestion"
          data-active={activeIndex === index ? 'true' : 'false'}
          onMouseEnter={() => onHover(index)}
          onMouseDown={() => onPick(suggestion)}
          role="option"
          aria-selected={activeIndex === index}
        >
          {suggestion.image ? (
            <span className="home-search__suggestion-thumb">
              <Image src={suggestion.image} alt="" width={36} height={36} style={{ objectFit: 'cover' }} />
            </span>
          ) : (
            <span className={`home-search__suggestion-icon home-search__suggestion-icon--${suggestion.type}`}>
              {suggestion.type === 'destination' ? <MapPin size={15} /> : <Ticket size={15} />}
            </span>
          )}
          <span className="home-search__suggestion-copy">
            <span className="home-search__suggestion-label">{highlightText(suggestion.label, query)}</span>
            <span className="home-search__suggestion-sub">{suggestion.sublabel}</span>
          </span>
          <ArrowRight size={14} className="home-search__suggestion-arrow" />
        </button>
      ))}
      <button type="button" className="home-search__dropdown-footer" onMouseDown={onSearchAll} onClick={onSearchAll}>
        <ArrowRight size={14} />
        View all results for &ldquo;{query}&rdquo;
      </button>
    </div>
  );
}
