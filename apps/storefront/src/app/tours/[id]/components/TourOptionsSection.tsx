'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Check, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourOptionViewModel } from '../lib/pdp-view-model';
import { applyPdpDiscount } from '../lib/pdp-booking';

interface Props {
  options: TourOptionViewModel[];
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onAddToCart: (id: string) => void;
  onBookNow: (id: string) => void;
  availabilityChecked?: boolean;
  optionAvailability?: Record<string, OptionAvailabilityUiState>;
}

export interface OptionAvailabilityUiState {
  status: 'available' | 'limited' | 'soldout' | 'blocked';
  availableSlots: number;
  note: string | null;
}

function DetailLine({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="bg-muted/40 rounded-xl px-3 py-2 text-sm">
      <span className="text-muted-foreground font-medium">{label}: </span>
      <span className="text-foreground">{value}</span>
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
  optionAvailability = {},
}: Props) {
  const availabilityResolved = availabilityChecked || Object.keys(optionAvailability).length > 0;
  const [expandedId, setExpandedId] = useState<string>(
    getPreferredExpandedOptionId(options, optionAvailability, availabilityResolved)
  );
  const expandedAvailability = expandedId ? optionAvailability[expandedId] : null;
  const expandedUnavailable = availabilityResolved
    ? !expandedAvailability || isOptionUnavailable(expandedAvailability)
    : Boolean(expandedAvailability && isOptionUnavailable(expandedAvailability));
  const resolvedExpandedId =
    expandedId && !expandedUnavailable
      ? expandedId
      : getPreferredExpandedOptionId(options, optionAvailability, availabilityResolved);

  if (!options.length) return null;

  return (
    <section className="mb-12 scroll-mt-24" id="options">
      <h2 className="text-foreground mb-4 text-xl font-bold">
        Choose from {options.length} tour option{options.length !== 1 ? 's' : ''}
      </h2>
      <div className="flex flex-col gap-3">
        {options.map((option) => {
          const isExpanded = resolvedExpandedId === option.id;
          const availability = optionAvailability[option.id] ?? null;
          const unavailable = availabilityResolved
            ? !availability || isOptionUnavailable(availability)
            : false;
          const availabilityLabel = getAvailabilityLabel(availability, availabilityResolved);
          const displayPrice = applyPdpDiscount(option.price, option.discountPct);
          const childDisplayPrice =
            option.childPrice !== null
              ? applyPdpDiscount(option.childPrice, option.discountPct)
              : null;
          const firstConfiguredTime = option.timeSlots[0] ?? null;
          const hasConfiguredStart = Boolean(option.availableFrom || firstConfiguredTime);
          return (
            <div
              key={option.id}
              className={`bg-card relative rounded-2xl border p-5 transition-all ${
                unavailable
                  ? 'border-border cursor-not-allowed opacity-55 grayscale-[0.2]'
                  : `cursor-pointer ${isExpanded ? 'border-marine shadow-[var(--shadow-card)]' : 'border-border hover:border-marine/40'}`
              }`}
              aria-disabled={unavailable ? 'true' : undefined}
              data-availability={availability?.status ?? 'unknown'}
              onClick={() => {
                if (unavailable) return;
                setExpandedId(option.id);
                onSelectOption(option.id);
              }}
            >
              {unavailable ? (
                <span className="absolute -top-2.5 left-4 rounded-full bg-slate-100 px-3 py-0.5 text-[0.68rem] font-bold text-slate-600 shadow-sm">
                  {availabilityLabel}
                </span>
              ) : null}
              {option.isPopular ? (
                <span
                  className={`bg-marine absolute -top-2.5 rounded-full px-3 py-0.5 text-[0.68rem] font-bold text-white ${unavailable ? 'left-48' : 'left-4'}`}
                >
                  Popular
                </span>
              ) : null}
              {option.isDefault ? (
                <span className="bg-card text-foreground absolute -top-2.5 right-4 rounded-full px-3 py-0.5 text-[0.68rem] font-bold shadow-sm">
                  Default
                </span>
              ) : null}

              <div className={`flex items-center justify-between ${isExpanded ? 'mb-3' : ''}`}>
                <h3
                  className={`font-bold ${isExpanded ? 'text-marine text-lg' : 'text-foreground text-base'}`}
                >
                  {option.title}
                </h3>
                {!isExpanded ? (
                  <div className="flex items-center gap-2">
                    {option.discountPct > 0 ? (
                      <span className="text-muted-foreground text-sm line-through">
                        {formatPrice(option.price)}
                      </span>
                    ) : null}
                    <span className="text-marine font-bold">{formatPrice(displayPrice)}</span>
                    <ChevronDown size={20} className="text-muted-foreground" />
                  </div>
                ) : (
                  <ChevronUp size={20} className="text-marine" />
                )}
              </div>

              {isExpanded ? (
                <>
                  {option.description ? (
                    <p className="text-muted-foreground mb-3 text-sm">{option.description}</p>
                  ) : null}
                  {option.summaryBullets.length > 0 ? (
                    <ul className="text-foreground mb-4 grid gap-2 text-sm sm:grid-cols-2">
                      {option.summaryBullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <Check
                            size={16}
                            className="mt-0.5 shrink-0 text-[var(--color-success)]"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="mb-4 flex flex-col gap-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <DetailLine label="Schedule" value={option.scheduleSummary} />
                      <DetailLine label="Capacity" value={option.capacitySummary} />
                      <DetailLine label="Logistics" value={option.logisticsSummary} />
                      <DetailLine label="Cut-off" value={option.cutoffLabel} />
                      <DetailLine
                        label="Languages"
                        value={option.languages.length ? option.languages.join(', ') : null}
                      />
                      <DetailLine
                        label="Pickup"
                        value={option.pickupEnabled ? 'Pickup configured for this option' : null}
                      />
                    </div>
                    {(option.timeSlots?.length ?? 0) > 0 ? (
                      <div className="bg-muted/50 text-foreground rounded-xl px-3 py-2 text-sm">
                        Available times: {option.timeSlots?.join(', ')}
                      </div>
                    ) : null}
                    {option.availabilityNote ? (
                      <div className="rounded-xl bg-[var(--bg-warning)] px-3 py-2 text-sm text-[var(--color-warning)]">
                        {option.availabilityNote}
                      </div>
                    ) : null}
                    {availability?.note ? (
                      <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
                        {availability.note}
                      </div>
                    ) : null}
                    {hasConfiguredStart ? (
                      <div className="bg-muted/50 mt-2 rounded-xl p-3">
                        <p className="text-muted-foreground mb-0.5 text-xs font-semibold tracking-wider uppercase">
                          Starting time
                        </p>
                        {option.availableFrom ? (
                          <p className="text-foreground m-0 text-sm font-medium">
                            {formatDateKey(option.availableFrom)}
                          </p>
                        ) : null}
                        {firstConfiguredTime ? (
                          <p className="text-marine m-0 mt-0.5 text-lg font-bold">
                            {firstConfiguredTime}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    {option.pickupAreas.length > 0 ? (
                      <div className="border-border bg-card rounded-xl border p-3">
                        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                          Pickup areas
                        </p>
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
                      </div>
                    ) : null}
                    {option.travelerTypePricing.length > 1 ? (
                      <div className="border-border bg-card rounded-xl border p-3">
                        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                          Traveler pricing
                        </p>
                        <div className="grid gap-1.5 text-sm sm:grid-cols-2">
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
                      </div>
                    ) : null}
                    {option.pricingTiers.length > 0 ? (
                      <div className="border-border bg-card rounded-xl border p-3">
                        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                          Price tiers
                        </p>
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
                      </div>
                    ) : null}
                    {option.pricingDateBlocks.length > 0 ? (
                      <div className="border-border bg-card rounded-xl border p-3 text-sm">
                        <span className="text-foreground font-semibold">Seasonal pricing: </span>
                        <span className="text-muted-foreground">
                          {option.pricingDateBlocks.length} date block
                          {option.pricingDateBlocks.length === 1 ? '' : 's'} configured
                        </span>
                      </div>
                    ) : null}
                    {option.addons.length > 0 ? (
                      <div className="border-border bg-card rounded-xl border p-3">
                        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                          Add-ons
                        </p>
                        <div className="grid gap-1.5 text-sm sm:grid-cols-2">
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
                      </div>
                    ) : null}
                    {option.bookingQuestions.length > 0 ? (
                      <div className="border-border bg-card rounded-xl border p-3">
                        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                          Booking questions
                        </p>
                        <div className="grid gap-1.5 text-sm">
                          {option.bookingQuestions.map((question) => (
                            <div key={question.question} className="text-foreground">
                              {question.question}
                              {question.required ? (
                                <span className="text-muted-foreground"> Required</span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    <div className="mt-1 flex flex-col gap-1.5">
                      {option.cancellationHrs ? (
                        <div className="flex items-center gap-2 text-sm text-[var(--color-success)]">
                          <Check size={20} className="shrink-0" />
                          <span>
                            Cancel before {option.cancellationHrs}h prior for a full refund
                          </span>
                        </div>
                      ) : null}
                      {option.reserveNowPay ? (
                        <div className="text-foreground flex items-center gap-2 text-sm">
                          <CreditCard size={20} className="text-muted-foreground shrink-0" />
                          <span>Reserve now and pay later.</span>
                        </div>
                      ) : null}
                      {option.policySummary.weather ? (
                        <div className="text-foreground text-sm">
                          Weather policy: {option.policySummary.weather}
                        </div>
                      ) : null}
                      {option.policySummary.child ? (
                        <div className="text-foreground text-sm">
                          Child policy: {option.policySummary.child}
                        </div>
                      ) : null}
                      {option.policySummary.reschedule ? (
                        <div className="text-foreground text-sm">
                          Reschedule policy: {option.policySummary.reschedule}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="border-border flex items-end justify-between border-t pt-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-marine text-xl font-bold">
                          {formatPrice(displayPrice)}
                        </span>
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
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        1 Adult x {formatPrice(displayPrice)}
                      </p>
                      {childDisplayPrice !== null ? (
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          Child price:{' '}
                          {childDisplayPrice === 0 ? 'Free' : formatPrice(childDisplayPrice)}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="border-marine text-marine hover:bg-marine/5 rounded-xl border-2 px-4 py-2.5 text-sm font-bold"
                        disabled={unavailable}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (unavailable) return;
                          onAddToCart(option.id);
                        }}
                      >
                        Add to Cart
                      </Button>
                      <Button
                        className="bg-marine hover:bg-marine/90 rounded-xl px-4 py-2.5 font-bold text-white shadow-md"
                        disabled={unavailable}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (unavailable) return;
                          onBookNow(option.id);
                        }}
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                </>
              ) : null}
              {!isExpanded && unavailable ? (
                <div className="border-border mt-4 flex items-center justify-between border-t pt-4">
                  <div className="text-sm">
                    <p className="text-foreground font-semibold">{formatPrice(displayPrice)}</p>
                    <p className="text-muted-foreground mt-0.5">{availabilityLabel}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="border-border text-muted-foreground rounded-xl border-2 px-4 py-2.5 text-sm font-bold"
                      disabled
                      onClick={(event) => event.stopPropagation()}
                    >
                      Add to Cart
                    </Button>
                    <Button
                      className="rounded-xl px-4 py-2.5 font-bold shadow-none"
                      disabled
                      onClick={(event) => event.stopPropagation()}
                    >
                      Book Now
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function isOptionUnavailable(availability: OptionAvailabilityUiState) {
  return (
    availability.status === 'blocked' ||
    availability.status === 'soldout' ||
    availability.availableSlots <= 0
  );
}

function getAvailabilityLabel(
  availability: OptionAvailabilityUiState | null,
  availabilityResolved = false
) {
  if (!availability)
    return availabilityResolved ? 'Not available for this date' : 'Check availability';
  if (availability.status === 'limited') return `${availability.availableSlots} left`;
  if (availability.status === 'soldout' || availability.status === 'blocked') {
    return 'Not available for this date';
  }
  return 'Available';
}

function getPreferredExpandedOptionId(
  options: TourOptionViewModel[],
  optionAvailability: Record<string, OptionAvailabilityUiState>,
  availabilityResolved = false
) {
  const availableOptions = options.filter((option) => {
    const availability = optionAvailability[option.id];
    return availabilityResolved
      ? Boolean(availability && !isOptionUnavailable(availability))
      : true;
  });
  const candidates = availableOptions.length > 0 || !availabilityResolved ? availableOptions : [];

  return (
    candidates.find((option) => option.isDefault)?.id ||
    candidates.find((option) => option.isPopular)?.id ||
    candidates[0]?.id ||
    ''
  );
}
