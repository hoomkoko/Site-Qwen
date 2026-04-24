'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Languages,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourOptionViewModel } from '../lib/pdp-view-model';
import { applyPdpDiscount, getPdpPricingUnitLabel } from '../lib/pdp-booking';

interface Props {
  options: TourOptionViewModel[];
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onAddToCart: (id: string) => void;
  onBookNow: (id: string) => void;
  availabilityChecked?: boolean;
  selectedOptionId?: string | null;
  selectedDate?: string | null;
  optionAvailability?: Record<string, OptionAvailabilityUiState>;
}

export interface OptionAvailabilityUiState {
  status: 'available' | 'limited' | 'soldout' | 'blocked';
  availableSlots: number;
  note: string | null;
}

interface DetailLineProps {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
}

function DetailLine({ icon, label, value }: DetailLineProps) {
  if (!value) return null;
  return (
    <div className="border-border bg-card flex items-start gap-2 rounded-lg border px-3 py-2 text-sm">
      <span className="text-marine mt-0.5 shrink-0">{icon}</span>
      <span>
        <span className="text-muted-foreground block text-xs font-semibold">{label}</span>
        <span className="text-foreground font-medium">{value}</span>
      </span>
    </div>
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

export function TourOptionsSection({
  options,
  formatPrice,
  onSelectOption,
  onAddToCart,
  onBookNow,
  availabilityChecked = false,
  selectedOptionId = null,
  selectedDate = null,
  optionAvailability = {},
}: Props) {
  const availabilityResolved = availabilityChecked || Object.keys(optionAvailability).length > 0;
  const [userExpandedId, setUserExpandedId] = useState<string | null>(null);

  if (!options.length) return null;

  const selectedOption = options.find((option) => option.id === selectedOptionId);
  const userExpandedOption = options.find((option) => option.id === userExpandedId);
  const expandedId =
    selectedOption && isOptionSelectable(selectedOption, optionAvailability, availabilityResolved)
      ? selectedOption.id
      : userExpandedOption &&
          isOptionSelectable(userExpandedOption, optionAvailability, availabilityResolved)
        ? userExpandedOption.id
        : getPreferredExpandedOptionId(options, optionAvailability, availabilityResolved);
  const selectedDateLabel = selectedDate ? formatDateKey(selectedDate) : null;

  return (
    <section className="mb-10 scroll-mt-24" id="options">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted-foreground m-0 text-xs font-bold tracking-wide uppercase">
            Live availability
          </p>
          <h2 className="text-foreground m-0 text-xl font-black">
            Choose from {options.length} option{options.length !== 1 ? 's' : ''}
          </h2>
          {selectedDateLabel ? (
            <p className="text-muted-foreground m-0 mt-1 text-sm">{selectedDateLabel}</p>
          ) : null}
        </div>
        <span className="border-border text-muted-foreground inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
          <BadgeCheck size={14} className="text-marine" />
          Live option rules
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {options.map((option) => {
          const availability = optionAvailability[option.id] ?? null;
          const state = getOptionState(availability, availabilityResolved);
          const isExpanded = expandedId === option.id && !state.unavailable;
          const isSelected = selectedOptionId === option.id || isExpanded;
          const displayPrice = applyPdpDiscount(option.price, option.discountPct);
          const childDisplayPrice =
            option.childPrice !== null
              ? applyPdpDiscount(option.childPrice, option.discountPct)
              : null;
          const firstConfiguredTime = option.timeSlots[0] ?? null;
          const hasConfiguredStart = Boolean(option.availableFrom || firstConfiguredTime);
          const unitLabel = getPdpPricingUnitLabel(option.pricingType);

          return (
            <article
              key={option.id}
              className={[
                'bg-card border-border overflow-hidden rounded-lg border transition-all',
                isSelected && !state.unavailable ? 'border-marine shadow-[var(--shadow-card)]' : '',
                state.unavailable ? 'bg-muted/30 opacity-75' : 'hover:border-marine/40',
              ]
                .filter(Boolean)
                .join(' ')}
              data-disabled={state.unavailable ? 'true' : 'false'}
              data-availability={availability?.status ?? 'unknown'}
              data-selected={isSelected ? 'true' : 'false'}
            >
              <button
                type="button"
                className="flex w-full flex-col gap-3 p-4 text-left transition-colors disabled:cursor-not-allowed sm:p-5"
                disabled={state.unavailable}
                onClick={() => {
                  if (state.unavailable) return;
                  setUserExpandedId(option.id);
                  onSelectOption(option.id);
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {isSelected && !state.unavailable ? (
                        <span className="bg-marine inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold text-white">
                          <Check size={13} />
                          Selected
                        </span>
                      ) : null}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.68rem] font-bold ${state.pillClass}`}
                      >
                        {state.icon}
                        {state.label}
                      </span>
                      {option.isPopular ? (
                        <span className="bg-coral/10 text-coral rounded-full px-2.5 py-1 text-[0.68rem] font-bold">
                          Popular
                        </span>
                      ) : null}
                      {option.isDefault ? (
                        <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[0.68rem] font-bold">
                          Recommended
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-foreground m-0 text-base font-black sm:text-lg">
                      {option.title}
                    </h3>
                    {option.description ? (
                      <p className="text-muted-foreground m-0 mt-1 line-clamp-2 text-sm">
                        {option.description}
                      </p>
                    ) : null}
                    <div className="text-muted-foreground mt-3 flex flex-wrap gap-2 text-xs">
                      {option.scheduleSummary ? (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock size={13} />
                          {option.scheduleSummary}
                        </span>
                      ) : null}
                      {option.capacitySummary ? (
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} />
                          {option.capacitySummary}
                        </span>
                      ) : null}
                      {option.logisticsSummary ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} />
                          {option.logisticsSummary}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:min-w-[150px] sm:justify-end">
                    <div className="text-right">
                      {option.discountPct > 0 || option.originalPrice ? (
                        <div className="text-muted-foreground text-xs line-through">
                          {formatPrice(option.originalPrice ?? option.price)}
                        </div>
                      ) : null}
                      <div className="text-foreground text-lg font-black">
                        {formatPrice(displayPrice)}
                      </div>
                      <div className="text-muted-foreground text-xs">{unitLabel}</div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={20} className="text-marine" />
                    ) : (
                      <ChevronDown size={20} className="text-muted-foreground" />
                    )}
                  </div>
                </div>
              </button>

              {isExpanded ? (
                <div className="border-border border-t px-4 pb-4 sm:px-5 sm:pb-5">
                  <div className="pt-4">
                    {option.summaryBullets.length > 0 ? (
                      <ul className="m-0 mb-4 grid list-none gap-2 p-0 text-sm sm:grid-cols-2">
                        {option.summaryBullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <Check
                              size={16}
                              className="mt-0.5 shrink-0 text-[var(--color-success)]"
                            />
                            <span className="text-foreground">{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="grid gap-2 sm:grid-cols-2">
                      <DetailLine
                        icon={<CalendarClock size={16} />}
                        label="Schedule"
                        value={option.scheduleSummary}
                      />
                      <DetailLine
                        icon={<Users size={16} />}
                        label="Capacity"
                        value={option.capacitySummary}
                      />
                      <DetailLine
                        icon={<MapPin size={16} />}
                        label="Meeting or pickup"
                        value={
                          option.logisticsSummary ||
                          (option.pickupEnabled ? 'Pickup configured for this option' : null)
                        }
                      />
                      <DetailLine
                        icon={<Clock size={16} />}
                        label="Cut-off"
                        value={option.cutoffLabel}
                      />
                      <DetailLine
                        icon={<Languages size={16} />}
                        label="Languages"
                        value={option.languages.length ? option.languages.join(', ') : null}
                      />
                      <DetailLine
                        icon={<ShieldCheck size={16} />}
                        label="Accessibility"
                        value={option.accessibilityLabel}
                      />
                    </div>

                    {(option.timeSlots?.length ?? 0) > 0 ? (
                      <ConfigBlock title="Start times">
                        <div className="flex flex-wrap gap-2">
                          {option.timeSlots.map((slot) => (
                            <span
                              key={slot}
                              className="border-border bg-card text-foreground rounded-full border px-3 py-1 text-sm font-semibold"
                            >
                              {slot}
                            </span>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.availabilityNote || availability?.note ? (
                      <ConfigBlock title="Availability notes">
                        <div className="grid gap-2 text-sm">
                          {option.availabilityNote ? (
                            <p className="m-0 rounded-lg bg-[var(--bg-warning)] px-3 py-2 text-[var(--color-warning)]">
                              {option.availabilityNote}
                            </p>
                          ) : null}
                          {availability?.note ? (
                            <p className="bg-muted text-muted-foreground m-0 rounded-lg px-3 py-2">
                              {availability.note}
                            </p>
                          ) : null}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {hasConfiguredStart ? (
                      <ConfigBlock title="First configured departure">
                        <div className="grid gap-1 text-sm">
                          {option.availableFrom ? (
                            <span className="text-foreground font-semibold">
                              {formatDateKey(option.availableFrom)}
                            </span>
                          ) : null}
                          {firstConfiguredTime ? (
                            <span className="text-marine text-lg font-black">
                              {firstConfiguredTime}
                            </span>
                          ) : null}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.pickupAreas.length > 0 ? (
                      <ConfigBlock title="Pickup coverage">
                        <div className="grid gap-2 sm:grid-cols-2">
                          {option.pickupAreas.map((area, index) => (
                            <div key={`${area.label ?? area.address ?? index}`} className="text-sm">
                              <span className="text-foreground font-semibold">
                                {area.label ?? area.address}
                              </span>
                              {area.address && area.label ? (
                                <span className="text-muted-foreground block">{area.address}</span>
                              ) : null}
                              {area.note ? (
                                <span className="text-muted-foreground block">{area.note}</span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.travelerTypePricing.length > 1 ? (
                      <ConfigBlock title="Traveler pricing">
                        <div className="grid gap-2 text-sm sm:grid-cols-2">
                          {option.travelerTypePricing.map((row) => (
                            <div
                              key={`${row.travelerType}-${row.ageRangeId ?? row.label}`}
                              className="flex justify-between gap-3"
                            >
                              <span className="text-muted-foreground">{row.label}</span>
                              <span className="text-foreground font-semibold">
                                {row.isFree
                                  ? 'Free'
                                  : row.price != null
                                    ? formatPrice(row.price)
                                    : 'Set by option'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.pricingTiers.length > 0 ? (
                      <ConfigBlock title="Price tiers">
                        <div className="grid gap-2">
                          {option.pricingTiers.map((tier) => (
                            <div key={`${tier.label}-${tier.kind}`} className="text-sm">
                              <span className="text-foreground font-semibold">{tier.label}</span>
                              <span className="text-muted-foreground">
                                {' '}
                                {formatPrice(tier.amount)}
                                {tier.minPartySize || tier.maxPartySize
                                  ? ` for ${tier.minPartySize ?? 1}-${tier.maxPartySize ?? '+'} guests`
                                  : ''}
                              </span>
                              {tier.description ? (
                                <span className="text-muted-foreground block">
                                  {tier.description}
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.pricingDateBlocks.length > 0 ? (
                      <ConfigBlock title="Seasonal pricing">
                        <p className="text-muted-foreground m-0 text-sm">
                          {option.pricingDateBlocks.length} date block
                          {option.pricingDateBlocks.length === 1 ? '' : 's'} configured
                        </p>
                      </ConfigBlock>
                    ) : null}

                    {option.addons.length > 0 ? (
                      <ConfigBlock title="Add-ons">
                        <div className="grid gap-2 text-sm sm:grid-cols-2">
                          {option.addons.map((addon) => (
                            <div key={addon.id} className="flex justify-between gap-3">
                              <span className="text-muted-foreground">{addon.label}</span>
                              <span className="text-foreground font-semibold">
                                {formatPrice(addon.price)}
                                {addon.perPerson ? ' per person' : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    {option.bookingQuestions.length > 0 ? (
                      <ConfigBlock title="Booking questions">
                        <div className="grid gap-2 text-sm">
                          {option.bookingQuestions.map((question) => (
                            <div
                              key={question.question}
                              className="bg-muted/40 flex justify-between gap-3 rounded-lg px-3 py-2"
                            >
                              <span className="text-foreground">{question.question}</span>
                              <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                                {question.required ? 'Required' : 'Optional'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </ConfigBlock>
                    ) : null}

                    <div className="mt-4 grid gap-2 text-sm">
                      {option.cancellationHrs ? (
                        <div className="flex items-center gap-2 text-[var(--color-success)]">
                          <Check size={18} className="shrink-0" />
                          <span>
                            Cancel before {option.cancellationHrs}h prior for a full refund
                          </span>
                        </div>
                      ) : null}
                      {option.reserveNowPay ? (
                        <div className="text-foreground flex items-center gap-2">
                          <CreditCard size={18} className="text-muted-foreground shrink-0" />
                          <span>Reserve now and pay later</span>
                        </div>
                      ) : null}
                      {option.policySummary.weather ? (
                        <div className="text-muted-foreground">
                          Weather policy: {option.policySummary.weather}
                        </div>
                      ) : null}
                      {option.policySummary.child ? (
                        <div className="text-muted-foreground">
                          Child policy: {option.policySummary.child}
                        </div>
                      ) : null}
                      {option.policySummary.reschedule ? (
                        <div className="text-muted-foreground">
                          Reschedule policy: {option.policySummary.reschedule}
                        </div>
                      ) : null}
                    </div>

                    <div className="border-border mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-marine text-xl font-black">
                            {formatPrice(displayPrice)}
                          </span>
                          <span className="text-muted-foreground text-xs">{unitLabel}</span>
                          {option.originalPrice || option.discountPct > 0 ? (
                            <span className="text-muted-foreground text-sm line-through">
                              {formatPrice(option.originalPrice ?? option.price)}
                            </span>
                          ) : null}
                          {option.discountPct ? (
                            <span className="bg-coral/10 text-coral rounded-full px-2 py-0.5 text-xs font-bold">
                              -{option.discountPct}%
                            </span>
                          ) : null}
                        </div>
                        <p className="text-muted-foreground m-0 mt-1 text-xs">
                          Adult baseline: {formatPrice(displayPrice)}
                        </p>
                        {childDisplayPrice !== null ? (
                          <p className="text-muted-foreground m-0 mt-0.5 text-xs">
                            Child:{' '}
                            {childDisplayPrice === 0 ? 'Free' : formatPrice(childDisplayPrice)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                          variant="outline"
                          className="border-marine text-marine hover:bg-marine/5 rounded-lg border-2 px-4 py-2.5 text-sm font-bold"
                          disabled={state.unavailable}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (state.unavailable) return;
                            onAddToCart(option.id);
                          }}
                        >
                          Add to Cart
                        </Button>
                        <Button
                          className="bg-marine hover:bg-marine/90 rounded-lg px-4 py-2.5 font-bold text-white shadow-md"
                          disabled={state.unavailable}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (state.unavailable) return;
                            onBookNow(option.id);
                          }}
                        >
                          Book Now
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {!isExpanded && state.unavailable ? (
                <div className="border-border flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="text-sm">
                    <p className="text-foreground m-0 font-semibold">{formatPrice(displayPrice)}</p>
                    <p className="text-muted-foreground m-0 mt-0.5">{state.description}</p>
                  </div>
                  <Button
                    variant="outline"
                    className="rounded-lg border-2 px-4 py-2.5 text-sm font-bold"
                    disabled
                  >
                    Unavailable
                  </Button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ConfigBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-border bg-muted/25 mt-3 rounded-lg border p-3">
      <p className="text-muted-foreground m-0 mb-2 text-xs font-bold tracking-wide uppercase">
        {title}
      </p>
      {children}
    </div>
  );
}

function isOptionUnavailable(availability: OptionAvailabilityUiState) {
  return (
    availability.status === 'blocked' ||
    availability.status === 'soldout' ||
    availability.availableSlots <= 0
  );
}

function isOptionSelectable(
  option: TourOptionViewModel,
  optionAvailability: Record<string, OptionAvailabilityUiState>,
  availabilityResolved = false
) {
  const availability = optionAvailability[option.id];
  if (!availabilityResolved) return true;
  return Boolean(availability && !isOptionUnavailable(availability));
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
      label: 'Blocked',
      description: availability.note || 'This option is blocked for the selected date',
      pillClass: 'bg-muted text-muted-foreground',
      icon: <AlertCircle size={13} />,
    };
  }

  if (availability.status === 'soldout' || availability.availableSlots <= 0) {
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
    icon: <Check size={13} />,
  };
}

function getPreferredExpandedOptionId(
  options: TourOptionViewModel[],
  optionAvailability: Record<string, OptionAvailabilityUiState>,
  availabilityResolved = false
) {
  const candidates = options.filter((option) =>
    isOptionSelectable(option, optionAvailability, availabilityResolved)
  );

  return (
    candidates.find((option) => option.isDefault)?.id ||
    candidates.find((option) => option.isPopular)?.id ||
    candidates[0]?.id ||
    ''
  );
}
