'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Users, ChevronDown, Languages, Check, Minus, Plus, CalendarDays } from 'lucide-react';
import { DatePicker } from './DatePicker';
import type { BookingCounts, UseBookingSelectionResult } from '../hooks/useBookingSelection';
import type { TourPdpViewModel } from '../lib/pdp-view-model';
import {
  buildPdpBookingBreakdown,
  buildPdpOptionPriceDisplay,
  getPdpPricingUnitLabel,
  resolvePdpLowestOptionOffer,
  type PdpOptionAvailabilityState,
} from '../lib/pdp-booking';

interface TourBookingSidebarProps {
  vm: TourPdpViewModel;
  booking: UseBookingSelectionResult;
  formatPrice: (n: number) => string;
  availabilityChecked: boolean;
  availabilityChecking?: boolean;
  onAvailabilityCheck: () => void | Promise<void>;
  onResetAvailability: () => void;
  availableDates?: Record<string, boolean>;
  dateAvailabilityLoading?: boolean;
  onDateCalendarRangeChange?: (from: string, to: string) => void;
  optionAvailability?: Record<string, PdpOptionAvailabilityState>;
  uiText: (key: string, fallback: string) => string;
}

export function TourBookingSidebar({
  vm,
  booking,
  formatPrice,
  availabilityChecked,
  availabilityChecking = false,
  onAvailabilityCheck,
  onResetAvailability,
  availableDates,
  dateAvailabilityLoading = false,
  onDateCalendarRangeChange,
  optionAvailability = {},
  uiText,
}: TourBookingSidebarProps) {
  const {
    counts,
    updateCount,
    bookDate,
    setBookDate,
    activeOption,
    setSelectedTime,
    selectedLang,
    setSelectedLang,
    availableLanguages,
    selectedAddons,
    guestsOpen,
    dateOpen,
    langOpen,
    guestsPos,
    datePos,
    langPos,
    guestsPillRef,
    datePillRef,
    langPillRef,
    setGuestsOpen,
    setDateOpen,
    setLangOpen,
    dateMin,
    dateMax,
    dateAvailableDays,
    dateBlackouts,
  } = booking;

  const breakdown = buildPdpBookingBreakdown({
    vm,
    option: activeOption,
    counts,
    selectedAddons,
  });
  const lowestOffer = resolvePdpLowestOptionOffer({
    vm,
    counts,
    selectedDate: bookDate,
    selectedLanguage: selectedLang,
    optionAvailability,
    availabilityChecked,
  });
  const selectedDisplay = buildPdpOptionPriceDisplay({ vm, option: activeOption, counts });
  const fromDisplay = lowestOffer?.display ?? selectedDisplay;
  const fromPricing = lowestOffer?.display.pricing ?? breakdown.pricing;
  const fromUnitLabel = getPdpPricingUnitLabel(fromPricing.pricingType);
  const quantityLabel = formatQuantityLabel(breakdown.pricing.pricingType, counts);
  const fromQuantityLabel = formatQuantityLabel(fromPricing.pricingType, counts);
  const selectedDateLabel = formatSidebarDate(bookDate);
  const guestTypes: Array<{
    type: keyof Pick<BookingCounts, 'adult' | 'child' | 'infant'>;
    label: string;
    sub: string;
    min: number;
  }> = [
    { type: 'adult', label: 'Adult', sub: 'Age 13+', min: 1 },
    { type: 'child', label: 'Child', sub: 'Age 2-12', min: 0 },
    { type: 'infant', label: 'Infant', sub: 'Under 2', min: 0 },
  ];
  const bookingPolicyRows = buildBookingPolicyRows({
    cancellationHrs: activeOption?.cancellationHrs ?? null,
    cancellationLabel: vm.summary.cancellationLabel,
    reserveNowPayLater: Boolean(vm.summary.reserveNowPayLater || activeOption?.reserveNowPay),
    uiText,
  });

  return (
    <div className="grid gap-3">
      <div
        className="border-border bg-card rounded-lg border p-4 shadow-[var(--shadow-card)]"
        data-booking-card
      >
        <div className="border-border border-b pb-4">
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
              From
            </span>
            {lowestOffer?.option.isPopular ? (
              <span className="bg-coral/10 text-coral rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold">
                Likely to sell out
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-foreground text-3xl leading-none font-black">
              {formatPrice(fromDisplay.totalPrice)}
            </span>
            {fromDisplay.hasDiscount ? (
              <span className="text-muted-foreground pb-0.5 text-sm line-through">
                {formatPrice(fromDisplay.baseTotalPrice)}
              </span>
            ) : null}
          </div>
          <p className="text-muted-foreground m-0 mt-1 text-xs">
            Lowest available for {fromQuantityLabel}
            {fromUnitLabel !== '/ person' ? ` ${fromUnitLabel}` : ''}
          </p>
        </div>

        <div className="mt-4 grid gap-2">
          <button
            type="button"
            ref={guestsPillRef}
            className={controlClassName(guestsOpen)}
            onClick={() => {
              const opening = !guestsOpen;
              setGuestsOpen(opening);
              setDateOpen(false);
              setLangOpen(false);
            }}
          >
            <Users size={16} className="text-marine" />
            <span className="flex-1 text-left">{quantityLabel}</span>
            <ChevronDown
              size={16}
              className={guestsOpen ? 'rotate-180 transition-transform' : ''}
            />
          </button>

          {guestsOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                  onClick={() => setGuestsOpen(false)}
                />
                <div style={getControlPopoverStyle(guestsPos, 288, 360)}>
                  <div className="border-border bg-card max-h-[calc(100vh-24px)] w-72 overflow-y-auto rounded-lg border p-4 shadow-[var(--shadow-card)]">
                    {breakdown.pricing.isHourly ? (
                      <GuestCounter
                        label="Hours"
                        sub="Minimum 1 hour"
                        value={counts.hours}
                        min={1}
                        onMinus={() => updateCount('hours', false)}
                        onPlus={() => updateCount('hours', true)}
                      />
                    ) : (
                      guestTypes.map(({ type, label, sub, min }) => (
                        <GuestCounter
                          key={type}
                          label={label}
                          sub={sub}
                          value={counts[type]}
                          min={min}
                          onMinus={() => updateCount(type, false)}
                          onPlus={() => updateCount(type, true)}
                        />
                      ))
                    )}
                    <button
                      type="button"
                      className="bg-marine hover:bg-marine/90 mt-3 w-full rounded-lg py-2.5 text-sm font-bold text-white transition-colors"
                      onClick={() => setGuestsOpen(false)}
                    >
                      Continue
                    </button>
                  </div>
                </div>
              </>,
              document.body
            )}

          <button
            type="button"
            ref={datePillRef}
            className={controlClassName(dateOpen)}
            onClick={() => {
              const opening = !dateOpen;
              setDateOpen(opening);
              setGuestsOpen(false);
              setLangOpen(false);
            }}
          >
            <CalendarDays size={16} className="text-marine" />
            <span className="flex-1 text-left">{selectedDateLabel || 'Select date'}</span>
            <ChevronDown size={16} className={dateOpen ? 'rotate-180 transition-transform' : ''} />
          </button>

          {dateOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                  onClick={() => setDateOpen(false)}
                />
                <div style={getCalendarPopoverStyle(datePos)}>
                  <div className="border-border bg-card overflow-hidden rounded-xl border shadow-[var(--shadow-popover)]">
                    <DatePicker
                      value={bookDate}
                      min={dateMin}
                      max={dateMax}
                      blackoutDates={dateBlackouts}
                      availableDates={availableDates}
                      requireKnownAvailability={Boolean(availableDates)}
                      availabilityLoading={dateAvailabilityLoading}
                      onVisibleRangeChange={onDateCalendarRangeChange}
                      inline={true}
                      monthCount={2}
                      onChange={(d) => {
                        setBookDate(d);
                        onResetAvailability();
                        setSelectedTime(null);
                        setDateOpen(false);
                      }}
                      availableDays={dateAvailableDays}
                    />
                  </div>
                </div>
              </>,
              document.body
            )}

          {availableLanguages.length > 0 ? (
            <>
              <button
                type="button"
                ref={langPillRef}
                className={controlClassName(langOpen)}
                onClick={() => {
                  const opening = !langOpen;
                  setLangOpen(opening);
                  setGuestsOpen(false);
                  setDateOpen(false);
                }}
              >
                <Languages size={16} className="text-marine" />
                <span className="flex-1 text-left">{selectedLang || availableLanguages[0]}</span>
                <ChevronDown
                  size={16}
                  className={langOpen ? 'rotate-180 transition-transform' : ''}
                />
              </button>

              {langOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <>
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                      onClick={() => setLangOpen(false)}
                    />
                    <div style={getControlPopoverStyle(langPos, 224, 260)}>
                      <div className="border-border bg-card max-h-[calc(100vh-24px)] w-56 overflow-y-auto rounded-lg border shadow-[var(--shadow-card)]">
                        {availableLanguages.map((lang) => {
                          const active = (selectedLang || availableLanguages[0]) === lang;
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => {
                                setSelectedLang(lang);
                                setLangOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                                active ? 'bg-marine/5 font-bold' : 'hover:bg-muted/50 font-medium'
                              }`}
                            >
                              <span>{lang}</span>
                              {active && (
                                <Check size={14} strokeWidth={3} className="text-marine" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>,
                  document.body
                )}
            </>
          ) : null}
        </div>

        <button
          type="button"
          className="bg-marine hover:bg-marine/90 mt-4 w-full rounded-lg py-3 text-base font-bold text-white shadow-md transition-colors disabled:cursor-not-allowed disabled:opacity-70"
          disabled={availabilityChecking}
          onClick={onAvailabilityCheck}
        >
          {availabilityChecking
            ? 'Checking availability...'
            : availabilityChecked
              ? 'Update availability'
              : 'Check availability'}
        </button>

        {availabilityChecked ? (
          <div className="border-border mt-4 border-t pt-4">
            {activeOption ? (
              <p className="text-muted-foreground m-0 mb-2 line-clamp-1 text-xs">
                Selected:{' '}
                <span className="text-foreground font-semibold">{activeOption.title}</span>
              </p>
            ) : null}
            <div className="text-foreground flex items-center justify-between gap-3 text-base font-black">
              <span>Total</span>
              <span>{formatPrice(breakdown.totalPrice)}</span>
            </div>
          </div>
        ) : null}
      </div>

      <TourBookingPolicyCard rows={bookingPolicyRows} />
    </div>
  );
}

interface BookingPolicyRow {
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}

function TourBookingPolicyCard({ rows }: { rows: BookingPolicyRow[] }) {
  if (rows.length === 0) return null;

  return (
    <div
      className="border-border bg-card rounded-lg border p-4 shadow-[var(--shadow-card)]"
      data-booking-policy-card
    >
      <div className="grid gap-5">
        {rows.map((row) => (
          <div key={row.title} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-success)] text-[var(--color-success)]">
              <Check size={18} strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <div className="text-foreground text-[15px] leading-5 font-black">{row.title}</div>
              <p className="m-0 mt-1 text-[15px] leading-relaxed text-[var(--text-body)]">
                {row.description}
                {row.href && row.linkLabel ? (
                  <>
                    {' '}
                    <a
                      href={row.href}
                      className="text-marine hover:text-marine/80 font-bold underline decoration-2 underline-offset-2 transition-colors"
                    >
                      {row.linkLabel}
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function buildBookingPolicyRows({
  cancellationHrs,
  cancellationLabel,
  reserveNowPayLater,
  uiText,
}: {
  cancellationHrs: number | null;
  cancellationLabel: string | null;
  reserveNowPayLater: boolean;
  uiText: (key: string, fallback: string) => string;
}): BookingPolicyRow[] {
  const cancellationHours = cancellationHrs ?? extractCancellationHours(cancellationLabel);
  const labelPromisesFreeCancellation = cancellationLabel
    ? /free cancellation/i.test(cancellationLabel)
    : true;
  const freeCancellation =
    cancellationHours === null ? labelPromisesFreeCancellation : cancellationHours > 0;
  const rows: BookingPolicyRow[] = [
    {
      title: uiText(
        freeCancellation ? 'free_cancellation' : 'cancellation_policy',
        freeCancellation ? 'Free cancellation' : 'Cancellation policy'
      ),
      description: buildCancellationDescription({
        cancellationHours,
        cancellationLabel,
        uiText,
      }),
    },
  ];

  if (reserveNowPayLater) {
    rows.push({
      title: uiText('reserve_now_pay_later_title', 'Reserve now & pay later'),
      description: uiText(
        'reserve_now_pay_later_description',
        'Keep your travel plans flexible - book your spot and pay nothing today.'
      ),
      href: '#faqs',
      linkLabel: uiText('read_more', 'Read more'),
    });
  }

  return rows;
}

function buildCancellationDescription({
  cancellationHours,
  cancellationLabel,
  uiText,
}: {
  cancellationHours: number | null;
  cancellationLabel: string | null;
  uiText: (key: string, fallback: string) => string;
}) {
  if (cancellationHours && cancellationHours > 0) {
    return `Cancel up to ${formatPolicyDuration(cancellationHours)} in advance for a full refund`;
  }

  if (cancellationLabel) return cancellationLabel;

  return uiText(
    'free_cancellation_description',
    'Cancel up to 24 hours in advance for a full refund'
  );
}

function extractCancellationHours(label: string | null) {
  if (!label) return null;
  const match = label.match(/(\d+)\s*(?:h|hour|hours)/i);
  return match ? Number(match[1]) : null;
}

function formatPolicyDuration(hours: number) {
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

function GuestCounter({
  label,
  sub,
  value,
  min,
  onMinus,
  onPlus,
}: {
  label: string;
  sub: string;
  value: number;
  min: number;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <span className="text-foreground font-semibold">{label}</span>
        <span className="text-muted-foreground ml-1 text-xs">({sub})</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border disabled:opacity-40"
          disabled={value <= min}
          onClick={onMinus}
          aria-label={`Decrease ${label}`}
        >
          <Minus size={13} />
        </button>
        <span className="w-6 text-center font-bold">{value}</span>
        <button
          type="button"
          className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border"
          onClick={onPlus}
          aria-label={`Increase ${label}`}
        >
          <Plus size={13} />
        </button>
      </div>
    </div>
  );
}

function controlClassName(open: boolean) {
  return [
    'focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none',
    open ? 'border-marine bg-marine/5' : 'border-transparent bg-muted/60 hover:bg-muted',
  ].join(' ');
}

function getCalendarPopoverStyle(pos: React.CSSProperties): React.CSSProperties {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(viewportWidth - 24, viewportWidth >= 768 ? 672 : 360);
  const estimatedHeight = viewportWidth >= 768 ? 430 : 520;
  const rawLeft = typeof pos.left === 'number' ? pos.left : 12;
  const left = Math.min(Math.max(12, rawLeft), Math.max(12, viewportWidth - width - 12));
  const rawTop = typeof pos.top === 'number' ? pos.top : 80;
  const top = Math.min(Math.max(12, rawTop), Math.max(12, viewportHeight - estimatedHeight - 12));

  return {
    position: 'fixed',
    top,
    left,
    width,
    zIndex: 100003,
  };
}

function getControlPopoverStyle(
  pos: React.CSSProperties,
  preferredWidth: number,
  estimatedHeight: number
): React.CSSProperties {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(viewportWidth - 24, preferredWidth);
  const rawLeft = typeof pos.left === 'number' ? pos.left : 12;
  const rawTop = typeof pos.top === 'number' ? pos.top : 80;
  const left = Math.min(Math.max(12, rawLeft), Math.max(12, viewportWidth - width - 12));
  const top = Math.min(Math.max(12, rawTop), Math.max(12, viewportHeight - estimatedHeight - 12));

  return {
    position: 'fixed',
    top,
    left,
    width,
    zIndex: 100003,
  };
}

function formatSidebarDate(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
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
    return `${guestTotal} guest${guestTotal === 1 ? '' : 's'}`;
  }

  return [
    `Adult x ${counts.adult}`,
    counts.child > 0 ? `Child x ${counts.child}` : null,
    counts.infant > 0 ? `Infant x ${counts.infant}` : null,
  ]
    .filter(Boolean)
    .join(', ');
}
