'use client';

import { RefObject } from 'react';
import { MapPin, Search } from 'lucide-react';
import { HeroMediaSlider } from './HeroMediaSlider';
import { SearchAutocomplete } from './SearchAutocomplete';
import { QuickIntentChips } from './QuickIntentChips';
import { useI18n } from '@/context/I18nContext';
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
  const { t } = useI18n();

  return (
    <section
      className="relative isolate flex min-h-[80vh] items-center text-white"
      aria-label="Hero discovery search"
    >
      <HeroMediaSlider
        images={images}
        currentSlide={currentSlide}
        visibleIndexes={visibleIndexes}
      />
      <div className="absolute inset-0 -z-2 bg-gradient-to-b from-[rgba(8,27,48,0.18)] via-[rgba(8,27,48,0.52)] to-[rgba(8,27,48,0.65)]" />

      <div className="container mx-auto flex w-full flex-col items-center px-8 pt-0 pb-[clamp(4rem,10vw,7rem)] text-center max-[480px]:px-4 max-md:px-5 max-md:pb-8 md:pt-[clamp(5rem,12vw,8rem)]">
        <h1
          className="mt-4 mb-0 max-w-[22ch] text-[clamp(2.1rem,6vw,4rem)] leading-[1.06] text-white! [&_.accent-text]:[background-image:linear-gradient(135deg,#fefeff_0%,#309cc6_100%)] [&_.accent-text]:[background-clip:text] [&_.accent-text]:[color:transparent] [&_.accent-text]:[-webkit-background-clip:text] [&_.accent-text]:[-webkit-text-fill-color:transparent]"
          dangerouslySetInnerHTML={{ __html: heading }}
        />

        <div ref={searchRef} className="mt-6 flex w-full max-w-[46rem] flex-col items-center">
          <div className="relative w-full">
            <div className="flex w-full overflow-hidden rounded-full bg-white/97 shadow-[0_4px_24px_rgba(0,0,0,0.12)]">
              <div className="flex flex-1 items-center gap-2 px-4 py-2.5">
                <MapPin size={18} className="shrink-0 text-gray-500" />
                <input
                  type="text"
                  className="flex-1 border-none bg-transparent text-[0.95rem] text-gray-800 outline-none placeholder:text-gray-400"
                  placeholder={t('hero_search_placeholder')}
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
                  aria-label={t('hero_search_btn')}
                  aria-haspopup="listbox"
                  aria-autocomplete="list"
                />
              </div>
              <button
                type="button"
                className="from-teal to-marine my-1 mr-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border-none bg-gradient-to-br px-5 py-2 font-sans text-sm font-bold whitespace-nowrap text-white transition-opacity duration-150 hover:opacity-90"
                onClick={onSubmitSearch}
                aria-label={t('hero_search_btn')}
              >
                <Search size={16} />
                {t('hero_search_btn')}
              </button>
            </div>

            {open && (
              <div className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-50">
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

          <QuickIntentChips tone="hero" className="mt-4 max-w-[44rem]" />
        </div>
      </div>
    </section>
  );
}
