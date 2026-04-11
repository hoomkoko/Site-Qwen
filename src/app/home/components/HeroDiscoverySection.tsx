'use client';

import { RefObject } from 'react';
import { MapPin, Search } from 'lucide-react';
import { HeroMediaSlider } from './HeroMediaSlider';
import { SearchAutocomplete } from './SearchAutocomplete';
import { QuickIntentChips } from './QuickIntentChips';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { useI18n } from '@/context/I18nContext';
import type { HomeSearchSuggestion, HomeSearchSuggestionGroup } from '../types';

interface HeroDiscoverySectionProps {
  images: string[];
  mediaMode?: 'category' | 'custom' | 'video';
  videoUrl?: string;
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
  suggestionGroups: HomeSearchSuggestionGroup[];
  showEmptyState: boolean;
  topSearchSuggestions: HomeSearchSuggestion[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  onPick: (suggestion: HomeSearchSuggestion) => void;
}

export function HeroDiscoverySection({
  images,
  mediaMode,
  videoUrl,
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
  suggestionGroups,
  showEmptyState,
  topSearchSuggestions,
  activeIndex,
  setActiveIndex,
  onPick,
}: HeroDiscoverySectionProps) {
  const { t } = useI18n();
  const searchButtonLabel =
    t('hero_search_btn') === 'hero_search_btn' ? 'Search' : t('hero_search_btn');
  const searchPlaceholder =
    t('hero_search_placeholder') === 'hero_search_placeholder'
      ? 'Where to?'
      : t('hero_search_placeholder');

  return (
    <section
      className="home-hero relative isolate flex min-h-[80vh] items-center text-white"
      aria-label="Hero discovery search"
    >
      <HeroMediaSlider
        images={images}
        mediaMode={mediaMode}
        videoUrl={videoUrl}
        currentSlide={currentSlide}
        visibleIndexes={visibleIndexes}
      />
      <div className="home-hero__veil absolute inset-0 -z-2 bg-gradient-to-b from-[rgba(8,27,48,0.18)] via-[rgba(8,27,48,0.52)] to-[rgba(8,27,48,0.65)]" />

      <div className="home-hero__inner container mx-auto flex w-full flex-col items-center px-8 pt-0 pb-[clamp(4rem,10vw,7rem)] text-center max-[480px]:px-4 max-md:px-5 max-md:pb-8 md:pt-[clamp(5rem,12vw,8rem)]">
        <h1
          className="home-hero__title mt-4 mb-0 max-w-[22ch] text-[clamp(2.1rem,6vw,4rem)] leading-[1.06] text-white! [&_.accent-text]:bg-linear-to-br [&_.accent-text]:from-white [&_.accent-text]:to-[#2e94be] [&_.accent-text]:bg-clip-text [&_.accent-text]:[-webkit-background-clip:text] [&_.accent-text]:[-webkit-text-fill-color:transparent]"
          dangerouslySetInnerHTML={{ __html: heading }}
        />

        <Popover
          open={open}
          onOpenChange={(nextOpen) => {
            setOpen(nextOpen);
            if (!nextOpen) setActiveIndex(-1);
          }}
        >
          <div
            ref={searchRef}
            className="home-hero__search mt-6 flex w-full max-w-[46rem] flex-col items-center"
          >
            <PopoverAnchor asChild>
              <div className="w-full">
                <div className="home-hero__search-shell flex w-full overflow-hidden rounded-full bg-white/97 shadow-[0_4px_24px_rgba(0,0,0,0.12)]">
                  <div className="home-hero__search-field flex flex-1 items-center gap-2 px-4 py-2.5">
                    <MapPin size={18} className="shrink-0 text-gray-500" />
                    <input
                      type="text"
                      className="home-hero__search-input flex-1 border-none bg-transparent text-[0.95rem] text-gray-800 outline-none placeholder:text-gray-400"
                      placeholder={searchPlaceholder}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(true);
                        setActiveIndex(-1);
                      }}
                      onFocus={() => setOpen(true)}
                      onKeyDown={onInputKeyDown}
                      role="combobox"
                      aria-expanded={open}
                      aria-controls="home-search-suggestions"
                      aria-activedescendant={
                        open && activeIndex >= 0 ? `search-option-${activeIndex}` : undefined
                      }
                      aria-label={searchButtonLabel}
                      aria-haspopup="listbox"
                      aria-autocomplete="list"
                    />
                  </div>
                  <button
                    type="button"
                    className="home-hero__search-button from-teal to-marine my-1 mr-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border-none bg-gradient-to-br px-5 py-2 font-sans text-sm font-bold whitespace-nowrap text-white transition-opacity duration-150 hover:opacity-90"
                    onClick={onSubmitSearch}
                    aria-label={searchButtonLabel}
                  >
                    <Search size={16} />
                    {searchButtonLabel}
                  </button>
                </div>
              </div>
            </PopoverAnchor>

            <PopoverContent
              side="bottom"
              align="center"
              sideOffset={10}
              avoidCollisions={false}
              className="home-hero__popover w-[min(92vw,46rem)] rounded-[28px] border border-black/[0.07] p-0 shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
              onOpenAutoFocus={(event) => event.preventDefault()}
            >
              <div className="overflow-hidden rounded-[28px] bg-white">
                <SearchAutocomplete
                  suggestions={suggestions}
                  groups={suggestionGroups}
                  activeIndex={activeIndex}
                  query={query}
                  onHover={setActiveIndex}
                  onPick={onPick}
                  onSearchAll={onSubmitSearch}
                  showEmptyState={showEmptyState}
                  topSearchSuggestions={topSearchSuggestions}
                />
              </div>
            </PopoverContent>

            <QuickIntentChips tone="hero" className="home-hero__chips mt-4 max-w-[44rem]" />
          </div>
        </Popover>
      </div>
    </section>
  );
}
