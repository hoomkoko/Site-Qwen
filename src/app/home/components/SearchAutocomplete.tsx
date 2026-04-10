'use client';

import Image from 'next/image';
import { ArrowRight, Clock3, Compass, MapPin, Sparkles, Tag, Ticket } from 'lucide-react';
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { useI18n } from '@/context/I18nContext';
import { cn } from '@/lib/utils';
import type { HomeSearchGroupId, HomeSearchSuggestion, HomeSearchSuggestionGroup } from '../types';

interface SearchAutocompleteProps {
  suggestions: HomeSearchSuggestion[];
  groups?: HomeSearchSuggestionGroup[];
  activeIndex: number;
  query: string;
  onHover: (index: number) => void;
  onPick: (suggestion: HomeSearchSuggestion) => void;
  onSearchAll: () => void;
  showEmptyState?: boolean;
  topSearchSuggestions?: HomeSearchSuggestion[];
}

function highlightText(label: string, query: string) {
  if (!query.trim()) return label;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = label.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) => {
    const active = part.toLowerCase() === query.toLowerCase();
    if (!active) return <span key={`${part}-${idx}`}>{part}</span>;
    return (
      <mark
        key={`${part}-${idx}`}
        className="text-marine rounded-sm bg-slate-100 px-0.5 font-semibold"
      >
        {part}
      </mark>
    );
  });
}

function getGroupLabel(groupId: HomeSearchGroupId, translate: (key: string) => string) {
  const translatedCategory = translate('category');
  const translatedLocation = translate('location');
  const translatedTours = translate('all_tours');

  switch (groupId) {
    case 'recent':
      return 'Recent Searches';
    case 'top-searches':
      return 'Top Searches';
    case 'destinations':
      return translatedLocation === 'location' ? 'Destinations' : `${translatedLocation}s`;
    case 'categories':
      return translatedCategory === 'category' ? 'Categories' : `${translatedCategory}s`;
    case 'tours':
      return translatedTours === 'all_tours' ? 'Tours' : translatedTours;
    default:
      return translate('search_suggestions') === 'search_suggestions'
        ? 'Suggestions'
        : translate('search_suggestions');
  }
}

function getSuggestionIcon(suggestion: HomeSearchSuggestion) {
  switch (suggestion.type) {
    case 'destination':
      return <MapPin size={15} />;
    case 'category':
      return <Tag size={15} />;
    case 'recent':
      return <Clock3 size={15} />;
    case 'top-search':
      return <Sparkles size={15} />;
    default:
      return <Ticket size={15} />;
  }
}

export function SearchAutocomplete({
  suggestions,
  groups,
  activeIndex,
  query,
  onHover,
  onPick,
  onSearchAll,
  showEmptyState = false,
  topSearchSuggestions = [],
}: SearchAutocompleteProps) {
  const { t } = useI18n();
  const visibleGroups =
    groups && groups.length > 0
      ? groups.filter((group) => group.items.length > 0)
      : suggestions.length > 0
        ? [{ id: 'tours' as const, items: suggestions }]
        : [];

  const indexedGroups = visibleGroups.reduce<{
    groups: Array<{
      id: HomeSearchGroupId;
      items: Array<{ suggestion: HomeSearchSuggestion; itemIndex: number }>;
    }>;
    nextIndex: number;
  }>(
    (acc, group) => ({
      groups: [
        ...acc.groups,
        {
          id: group.id,
          items: group.items.map((suggestion, index) => ({
            suggestion,
            itemIndex: acc.nextIndex + index,
          })),
        },
      ],
      nextIndex: acc.nextIndex + group.items.length,
    }),
    { groups: [], nextIndex: 0 }
  ).groups;

  const emptyTitle =
    t('search_no_matches') === 'search_no_matches'
      ? `No direct matches for "${query}"`
      : t('search_no_matches');

  const viewAllLabel =
    t('search_view_all') === 'search_view_all' ? 'View all results for' : t('search_view_all');
  const browseAllLabel = t('all_tours') === 'all_tours' ? 'Browse all tours' : t('all_tours');

  return (
    <Command shouldFilter={false} className="home-search-autocomplete rounded-[28px] bg-white">
      <CommandList
        id="home-search-suggestions"
        className="home-search-autocomplete__list max-h-[26rem] overflow-y-auto p-0"
      >
        {showEmptyState ? (
          <div className="home-search-autocomplete__empty border-b border-slate-100 bg-slate-50/80 px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="home-search-autocomplete__empty-icon text-marine inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Compass size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{emptyTitle}</p>
                <p className="mt-1 text-sm leading-5 text-slate-500">
                  Try a broader keyword or jump into one of the suggested searches below.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {indexedGroups.map((group, groupIndex) => (
          <div key={group.id}>
            {groupIndex > 0 ? <CommandSeparator className="mx-5" /> : null}
            <CommandGroup
              heading={getGroupLabel(group.id, t)}
              className="px-3 py-3 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-2 [&_[cmdk-group-heading]]:text-[0.68rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:uppercase"
            >
              {group.items.map(({ suggestion, itemIndex }) => {
                const selected = itemIndex === activeIndex;

                return (
                  <CommandItem
                    key={suggestion.id}
                    id={`search-option-${itemIndex}`}
                    value={`${suggestion.label} ${suggestion.sublabel}`}
                    onSelect={() => onPick(suggestion)}
                    onMouseMove={() => onHover(itemIndex)}
                    className={cn(
                      'home-search-autocomplete__item',
                      'min-h-[3.65rem] cursor-pointer rounded-2xl border border-transparent px-3 py-2.5 transition-[background-color,border-color,color,box-shadow] duration-150',
                      'hover:bg-slate-50/80',
                      'data-[selected=true]:!text-foreground data-[selected=true]:!border-slate-200 data-[selected=true]:!bg-slate-50 data-[selected=true]:shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]'
                    )}
                  >
                    {suggestion.image ? (
                      <span className="size-10 shrink-0 overflow-hidden rounded-xl">
                        <Image
                          src={suggestion.image}
                          alt=""
                          width={40}
                          height={40}
                          className="h-full w-full object-cover"
                        />
                      </span>
                    ) : (
                      <span
                        className={cn(
                          'inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-150',
                          selected
                            ? 'text-marine bg-white shadow-sm ring-1 ring-slate-200'
                            : suggestion.type === 'destination'
                              ? 'bg-teal-pale text-marine'
                              : suggestion.type === 'top-search'
                                ? 'text-marine bg-slate-100'
                                : 'bg-teal-wash text-marine'
                        )}
                      >
                        {getSuggestionIcon(suggestion)}
                      </span>
                    )}
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                      <span className="home-search-autocomplete__label text-navy truncate text-[0.92rem] font-semibold">
                        {highlightText(suggestion.label, query)}
                      </span>
                      <span className="home-search-autocomplete__sublabel truncate text-[0.76rem] text-slate-500">
                        {suggestion.sublabel}
                      </span>
                    </span>
                    <ArrowRight
                      size={14}
                      className={cn(
                        'shrink-0 transition-colors duration-150',
                        selected ? 'text-marine' : 'text-slate-400'
                      )}
                    />
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </div>
        ))}

        {!visibleGroups.length && topSearchSuggestions.length > 0 ? (
          <CommandGroup
            heading="Top Searches"
            className="px-3 py-3 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-2 [&_[cmdk-group-heading]]:text-[0.68rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:uppercase"
          >
            {topSearchSuggestions.map((suggestion) => (
              <CommandItem
                key={suggestion.id}
                value={`${suggestion.label} ${suggestion.sublabel}`}
                onSelect={() => onPick(suggestion)}
                className="home-search-autocomplete__item min-h-[3.4rem] cursor-pointer rounded-2xl px-3 py-2.5 transition-[background-color,border-color,color,box-shadow] duration-150 hover:bg-slate-50/80 data-[selected=true]:!bg-slate-50"
              >
                <span className="text-marine inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                  <Sparkles size={15} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                  <span className="home-search-autocomplete__label text-navy truncate text-[0.92rem] font-semibold">
                    {suggestion.label}
                  </span>
                  <span className="home-search-autocomplete__sublabel truncate text-[0.76rem] text-slate-500">
                    {suggestion.sublabel}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>

      <button
        type="button"
        className="home-search-autocomplete__footer text-marine hover:bg-teal-wash flex w-full cursor-pointer items-center justify-center gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm font-semibold transition-colors duration-150"
        onMouseDown={onSearchAll}
        onClick={onSearchAll}
      >
        <ArrowRight size={14} />
        {query.trim() ? `${viewAllLabel} "${query}"` : browseAllLabel}
      </button>
    </Command>
  );
}
