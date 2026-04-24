'use client';

import React from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  Languages,
  MapPin,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BookingCounts } from '../hooks/useBookingSelection';
import type { TourOptionViewModel, TourPdpViewModel } from '../lib/pdp-view-model';
import {
  buildPdpOptionPriceDisplay,
  getPdpPricingUnitLabel,
  isPdpOptionBookableOnDate,
  type PdpOptionAvailabilityState,
} from '../lib/pdp-booking';

interface Props {
  vm: TourPdpViewModel;
  options: TourOptionViewModel[];
  counts: BookingCounts;
  selectedTime: string | null;
  selectedLanguage: string | null;
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onSelectTime: (id: string, time: string) => void;
  onAddToCart: (id: string) => void;
  onBookNow: (id: string) => void;
  availabilityChecked?: boolean;
  selectedOptionId?: string | null;
  selectedDate?: string | null;
  optionAvailability?: Record<string, OptionAvailabilityUiState>;
}

export type OptionAvailabilityUiState = PdpOptionAvailabilityState;

export function TourOptionsSection({
  vm,
  options,
  counts,
  selectedTime,
  selectedLanguage,
  formatPrice,
  onSelectOption,
  onSelectTime,
  onAddToCart,
  onBookNow,
  availabilityChecked = false,
  selectedOptionId = null,
  selectedDate = null,
  optionAvailability = {},
}: Props) {
  const availabilityResolved = availabilityChecked || Object.keys(optionAvailability).length > 0;
  const selectedDateLabel = selectedDate ? formatDateKey(selectedDate) : null;

  if (!options.length) return null;

  return (
    <section className="mb-10 scroll-mt-24" id="options">
      <div className="mb-4">
        <p className="text-muted-foreground m-0 text-xs font-bold tracking-wide uppercase">
          Choose from {options.length} available option{options.length !== 1 ? 's' : ''}
        </p>
        <h2 className="text-foreground m-0 mt-1 text-xl font-black">Select your experience</h2>
        {selectedDateLabel ? (
          <p className="text-muted-foreground m-0 mt-1 text-sm">{selectedDateLabel}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        {options.map((option) => {
          const availability = optionAvailability[option.id] ?? null;
          const state = getOptionState(availability, availabilityResolved);
          const isSelected = selectedOptionId === option.id;
          const priceDisplay = buildPdpOptionPriceDisplay({ vm, option, counts });
          const unitLabel = getPdpPricingUnitLabel(priceDisplay.pricing.pricingType);
          const quantityLabel = formatQuantityLabel(priceDisplay.pricing.pricingType, counts);
          const times = option.timeSlots;
          const effectiveSelectedTime =
            isSelected && selectedTime && times.includes(selectedTime)
              ? selectedTime
              : isSelected
                ? (times[0] ?? null)
                : null;
          const languageLabel = formatLanguageLabel(option, selectedLanguage, isSelected);
          const meetingLabel = formatMeetingLabel(option);
          const canonicalDateLabel = formatOptionCanonicalDateLabel(option);
          const benefits = buildBenefitLines(option);

          return (
            <article
              key={option.id}
              className={[
                'bg-card border-border overflow-hidden rounded-lg border transition-colors',
                isSelected && !state.unavailable ? 'border-marine shadow-[var(--shadow-card)]' : '',
                state.unavailable ? 'bg-muted/25 opacity-80' : 'hover:border-marine/40',
              ]
                .filter(Boolean)
                .join(' ')}
              data-availability={availability?.status ?? 'unknown'}
              data-selected={isSelected ? 'true' : 'false'}
              data-option-card
            >
              <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <OptionStatePill state={state} selected={isSelected && !state.unavailable} />
                    {option.isPopular ? (
                      <span className="bg-coral/10 text-coral rounded-full px-2.5 py-1 text-[0.68rem] font-bold">
                        Likely to sell out
                      </span>
                    ) : null}
                    {option.isDefault ? (
                      <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[0.68rem] font-bold">
                        Recommended
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className="focus-visible:ring-marine/40 block w-full rounded-md text-left focus-visible:ring-2 focus-visible:outline-none"
                    disabled={state.unavailable}
                    onClick={() => {
                      onSelectOption(option.id);
                      if (times[0]) onSelectTime(option.id, times[0]);
                    }}
                  >
                    <h3 className="text-foreground m-0 text-base font-black sm:text-lg">
                      {option.title}
                    </h3>
                    {option.description ? (
                      <p className="text-muted-foreground m-0 mt-1 line-clamp-2 text-sm leading-relaxed">
                        {option.description}
                      </p>
                    ) : null}
                  </button>

                  <div className="text-muted-foreground mt-3 grid gap-2 text-sm">
                    <CompactFact icon={<Timer size={15} />} value={vm.summary.durationLabel} />
                    <CompactFact icon={<Languages size={15} />} value={languageLabel} />
                    <CompactFact icon={<CalendarDays size={15} />} value={canonicalDateLabel} />
                    <CompactFact icon={<MapPin size={15} />} value={meetingLabel} />
                  </div>

                  {times.length > 0 ? (
                    <div className="mt-4">
                      <p className="text-muted-foreground m-0 mb-2 text-xs font-bold tracking-wide uppercase">
                        Starting time
                      </p>
                      <div className="flex flex-wrap gap-2" data-time-slot-group={option.id}>
                        {times.map((time) => {
                          const slotSelected = effectiveSelectedTime === time;
                          const disabled = state.unavailable;
                          return (
                            <button
                              key={time}
                              type="button"
                              disabled={disabled}
                              className={[
                                'rounded-full border px-3 py-1.5 text-sm font-bold transition-colors',
                                slotSelected
                                  ? 'border-marine bg-marine text-white'
                                  : 'border-border bg-card text-foreground hover:border-marine/60',
                                disabled
                                  ? 'border-border bg-muted text-muted-foreground cursor-not-allowed'
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              data-time-slot={time}
                              data-slot-selected={slotSelected ? 'true' : 'false'}
                              data-slot-state={disabled ? 'unavailable' : 'available'}
                              onClick={() => onSelectTime(option.id, time)}
                            >
                              {time}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {benefits.length > 0 ? (
                    <div className="mt-4 grid gap-2">
                      {benefits.map((benefit) => (
                        <div
                          key={benefit}
                          className="flex items-start gap-2 text-sm text-[var(--color-success)]"
                        >
                          <Check size={16} className="mt-0.5 shrink-0" />
                          <span>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col justify-between gap-4 sm:min-w-[178px] sm:items-end">
                  <div className="sm:text-right">
                    {priceDisplay.hasDiscount ? (
                      <div className="text-muted-foreground text-sm line-through">
                        {formatPrice(priceDisplay.baseTotalPrice)}
                      </div>
                    ) : null}
                    <div className="text-foreground text-2xl leading-none font-black">
                      {formatPrice(priceDisplay.totalPrice)}
                    </div>
                    <div className="text-muted-foreground mt-1 text-xs">
                      {quantityLabel}
                      {unitLabel !== '/ person' ? ` ${unitLabel}` : ''}
                    </div>
                  </div>

                  <div className="grid w-full gap-2 sm:w-auto">
                    {state.unavailable ? (
                      <Button
                        variant="outline"
                        className="rounded-lg border-2 px-4 py-2.5"
                        disabled
                      >
                        Unavailable
                      </Button>
                    ) : (
                      <>
                        <Button
                          className="bg-marine hover:bg-marine/90 rounded-lg px-4 py-2.5 font-bold text-white"
                          onClick={() => {
                            if (times[0] && (!selectedTime || selectedOptionId !== option.id)) {
                              onSelectTime(option.id, times[0]);
                            } else {
                              onSelectOption(option.id);
                            }
                            onBookNow(option.id);
                          }}
                        >
                          Book now
                        </Button>
                        <Button
                          variant="outline"
                          className="border-marine text-marine hover:bg-marine/5 rounded-lg border-2 px-4 py-2.5 text-sm font-bold"
                          onClick={() => {
                            if (times[0] && (!selectedTime || selectedOptionId !== option.id)) {
                              onSelectTime(option.id, times[0]);
                            } else {
                              onSelectOption(option.id);
                            }
                            onAddToCart(option.id);
                          }}
                        >
                          Add to cart
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function CompactFact({ icon, value }: { icon: React.ReactNode; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <span className="flex min-w-0 items-start gap-2">
      <span className="text-marine mt-0.5 shrink-0">{icon}</span>
      <span className="line-clamp-1">{value}</span>
    </span>
  );
}

function OptionStatePill({
  state,
  selected,
}: {
  state: ReturnType<typeof getOptionState>;
  selected: boolean;
}) {
  if (selected) {
    return (
      <span className="bg-marine inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold text-white">
        <Check size={13} />
        Selected
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold ${state.pillClass}`}
    >
      {state.icon}
      {state.label}
    </span>
  );
}

function formatDateKey(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function addDaysToDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function resolveOptionCanonicalStartDate(option: TourOptionViewModel) {
  if (!option.availableFrom) return null;

  for (let offset = 0; offset <= 730; offset += 1) {
    const candidate = addDaysToDateKey(option.availableFrom, offset);
    if (option.availableUntil && candidate > option.availableUntil) return null;
    if (isPdpOptionBookableOnDate(option, candidate)) return candidate;
  }

  return null;
}

function formatOptionCanonicalDateLabel(option: TourOptionViewModel) {
  const startDate = resolveOptionCanonicalStartDate(option);
  return startDate ? `Starts ${formatDateKey(startDate)}` : null;
}

function formatQuantityLabel(pricingType: string, counts: BookingCounts) {
  if (pricingType === 'PER_HOUR') {
    return `${counts.hours} hour${counts.hours === 1 ? '' : 's'}`;
  }

  const guestTotal = counts.adult + counts.child + counts.infant;
  if (
    pricingType === 'PER_GROUP' ||
    pricingType === 'PER_VEHICLE' ||
    pricingType === 'PER_BOAT' ||
    pricingType === 'PER_TABLE' ||
    pricingType === 'PER_PACKAGE'
  ) {
    return `Total for ${guestTotal} guest${guestTotal === 1 ? '' : 's'}`;
  }

  return [
    `${counts.adult} adult${counts.adult === 1 ? '' : 's'}`,
    counts.child > 0 ? `${counts.child} child${counts.child === 1 ? '' : 'ren'}` : null,
    counts.infant > 0 ? `${counts.infant} infant${counts.infant === 1 ? '' : 's'}` : null,
  ]
    .filter(Boolean)
    .join(', ');
}

function formatLanguageLabel(
  option: TourOptionViewModel,
  selectedLanguage: string | null,
  isSelected: boolean
) {
  if (isSelected && selectedLanguage) return selectedLanguage;
  if (option.languages.length === 1) return option.languages[0];
  if (option.languages.length > 1) return `${option.languages.length} languages available`;
  return null;
}

function formatMeetingLabel(option: TourOptionViewModel) {
  if (option.meetingAddresses[0]?.address) return option.meetingAddresses[0].address;
  if (option.meetingPoint) return option.meetingPoint;
  if (option.pickupEnabled) return 'Pickup available';
  return null;
}

function buildBenefitLines(option: TourOptionViewModel) {
  return [
    option.cancellationHrs
      ? `Free cancellation until ${option.cancellationHrs}h before start`
      : null,
    option.reserveNowPay ? 'Reserve now and pay later' : null,
  ].filter((line): line is string => Boolean(line));
}

function isOptionUnavailable(availability: OptionAvailabilityUiState) {
  return (
    availability.status === 'blocked' ||
    availability.status === 'soldout' ||
    availability.availableSlots <= 0
  );
}

function getOptionState(
  availability: OptionAvailabilityUiState | null,
  availabilityResolved = false
) {
  if (!availability) {
    return availabilityResolved
      ? {
          unavailable: true,
          label: 'Unavailable',
          description: 'Not available for the selected date',
          pillClass: 'bg-[var(--bg-error)] text-[var(--color-error)]',
          icon: <AlertCircle size={13} />,
        }
      : {
          unavailable: false,
          label: 'Pending',
          description: 'Availability has not been checked',
          pillClass: 'bg-muted text-muted-foreground',
          icon: <Clock size={13} />,
        };
  }

  if (availability.status === 'limited' && availability.availableSlots > 0) {
    return {
      unavailable: false,
      label: `${availability.availableSlots} left`,
      description: 'Limited availability',
      pillClass: 'bg-[var(--bg-warning)] text-[var(--color-warning)]',
      icon: <AlertCircle size={13} />,
    };
  }

  if (availability.status === 'blocked') {
    return {
      unavailable: true,
      label: 'Not available',
      description: availability.note || 'This option is blocked for the selected date',
      pillClass: 'bg-muted text-muted-foreground',
      icon: <AlertCircle size={13} />,
    };
  }

  if (availability.status === 'soldout' || isOptionUnavailable(availability)) {
    return {
      unavailable: true,
      label: 'Sold out',
      description: availability.note || 'Sold out for the selected date',
      pillClass: 'bg-[var(--bg-error)] text-[var(--color-error)]',
      icon: <AlertCircle size={13} />,
    };
  }

  return {
    unavailable: false,
    label: 'Available',
    description: 'Available for the selected date',
    pillClass: 'bg-[var(--bg-success)] text-[var(--color-success)]',
    icon: <ShieldCheck size={13} />,
  };
}
