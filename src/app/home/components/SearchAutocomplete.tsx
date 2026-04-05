'use client';

import Image from 'next/image';
import { ArrowRight, MapPin, Ticket } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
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
      <mark key={`${part}-${idx}`} className="bg-teal-wash text-teal rounded-sm font-semibold">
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
  const { t } = useI18n();

  if (!suggestions.length) {
    return (
      <div
        className="overflow-hidden rounded-3xl border border-black/[0.07] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
        role="listbox"
        aria-label="No suggestions"
      >
        <div className="px-4 py-5 text-center text-sm text-gray-500">
          {t('search_no_matches')}
        </div>
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-3xl border border-black/[0.07] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
      role="listbox"
      aria-label="Search suggestions"
    >
      <div className="px-4 pt-3 pb-1.5 font-sans text-[0.68rem] font-bold tracking-[0.1em] text-gray-500 uppercase">
        {t('search_suggestions')}
      </div>
      {suggestions.map((suggestion, index) => (
        <button
          key={suggestion.id}
          id={`search-option-${index}`}
          type="button"
          className={`flex w-full cursor-pointer items-center gap-3 border-none bg-transparent px-4 py-2 text-left transition-colors duration-100 ${
            activeIndex === index ? 'bg-teal-wash' : 'hover:bg-teal-wash'
          }`}
          onMouseEnter={() => onHover(index)}
          onMouseDown={() => onPick(suggestion)}
          role="option"
          aria-selected={activeIndex === index}
        >
          {suggestion.image ? (
            <span className="size-9 shrink-0 overflow-hidden rounded-lg">
              <Image
                src={suggestion.image}
                alt=""
                width={36}
                height={36}
                className="object-cover"
              />
            </span>
          ) : (
            <span
              className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${
                suggestion.type === 'destination'
                  ? 'bg-teal-pale text-marine'
                  : 'bg-teal-wash text-marine'
              }`}
            >
              {suggestion.type === 'destination' ? <MapPin size={15} /> : <Ticket size={15} />}
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
            <span className="text-navy truncate text-[0.9rem] font-semibold">
              {highlightText(suggestion.label, query)}
            </span>
            <span className="text-[0.74rem] text-gray-500">{suggestion.sublabel}</span>
          </span>
          <ArrowRight size={14} className="shrink-0 text-gray-400" />
        </button>
      ))}
      <button
        type="button"
        className="text-marine hover:bg-teal-wash flex w-full cursor-pointer items-center justify-center gap-2 border-t border-none border-gray-100 bg-gray-50 px-4 py-3 text-sm font-semibold transition-colors duration-150"
        onMouseDown={onSearchAll}
        onClick={onSearchAll}
      >
        <ArrowRight size={14} />
        {t('search_view_all')} &ldquo;{query}&rdquo;
      </button>
    </div>
  );
}
