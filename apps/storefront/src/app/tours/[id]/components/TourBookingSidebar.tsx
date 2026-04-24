'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Users,
  ChevronDown,
  Languages,
  Check,
  Minus,
  Plus,
  Trophy,
  MessageCircle,
  Link as LinkIcon,
  CalendarDays,
  MapPin,
} from 'lucide-react';
import { DatePicker } from './DatePicker';
import { toast } from '@/components/Toast';
import type { TourPdpViewModel } from '../lib/pdp-view-model';
import type { BookingCounts, UseBookingSelectionResult } from '../hooks/useBookingSelection';
import { buildPdpBookingBreakdown, getPdpPricingUnitLabel } from '../lib/pdp-booking';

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
  const pricing = breakdown.pricing;
  const effectivePricingType = pricing.pricingType;
  const unitLabel = getPdpPricingUnitLabel(effectivePricingType);
  const selectedDateLabel = formatSidebarDate(bookDate);
  const quantityLabel = formatQuantityLabel(effectivePricingType, counts);
  const selectedLogisticsLabel =
    activeOption?.logisticsSummary ||
    (activeOption?.pickupEnabled ? 'Pickup configured' : null) ||
    vm.summary.pickupLabel ||
    'Meeting details confirmed after booking';
  const trustSignals = [
    vm.summary.cancellationLabel
      ? { title: 'Cancellation', sub: vm.summary.cancellationLabel }
      : null,
    vm.summary.confirmationLabel
      ? { title: 'Confirmation', sub: vm.summary.confirmationLabel }
      : null,
    vm.summary.pickupLabel ? { title: 'Pickup & meeting', sub: vm.summary.pickupLabel } : null,
    activeOption?.capacitySummary ? { title: 'Capacity', sub: activeOption.capacitySummary } : null,
  ].filter((item): item is { title: string; sub: string } => Boolean(item));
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

  return (
    <>
      <div
        className="border-border bg-card rounded-lg border p-4 shadow-[var(--shadow-card)]"
        data-booking-card
      >
        {/* Price header */}
        <div className="border-border mb-4 border-b pb-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
              From
            </span>
            {vm.pricing.customTag ? (
              <span className="bg-coral/10 text-coral rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold">
                {vm.pricing.customTag}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            {(() => {
              const otaP = vm.pricing.otaPrice || 0;
              return (
                <>
                  <span
                    className={`text-3xl leading-none font-black ${vm.pricing.isGroupPackage ? 'text-coral' : 'text-foreground'}`}
                  >
                    {formatPrice(pricing.primaryPrice)}
                  </span>
                  <span className="text-muted-foreground pb-0.5 text-sm">{unitLabel}</span>
                  {otaP > 0 && otaP > pricing.primaryPrice ? (
                    <span className="text-muted-foreground pb-0.5 text-sm line-through">
                      {formatPrice(otaP)}
                    </span>
                  ) : pricing.primaryDiscountPct > 0 ? (
                    <span className="text-muted-foreground pb-0.5 text-sm line-through">
                      {formatPrice(pricing.primaryBasePrice)}
                    </span>
                  ) : null}
                  {otaP > 0 && otaP > pricing.primaryPrice ? (
                    <span className="ml-auto rounded-full bg-[var(--bg-success)] px-2.5 py-0.5 text-[0.68rem] font-bold text-[var(--color-success)]">
                      Save {Math.round((1 - pricing.primaryPrice / otaP) * 100)}%
                    </span>
                  ) : pricing.primaryDiscountPct > 0 ? (
                    <span className="ml-auto rounded-full bg-[var(--bg-success)] px-2.5 py-0.5 text-[0.68rem] font-bold text-[var(--color-success)]">
                      Save {pricing.primaryDiscountPct}%
                    </span>
                  ) : null}
                </>
              );
            })()}
          </div>
          {activeOption ? (
            <div className="border-border bg-muted/30 mt-4 rounded-lg border p-3">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <p className="text-muted-foreground m-0 text-[0.68rem] font-bold tracking-wide uppercase">
                    Selected option
                  </p>
                  <p className="text-foreground m-0 mt-0.5 text-sm font-bold">
                    {activeOption.title}
                  </p>
                </div>
                {activeOption.isPopular ? (
                  <span className="bg-marine/10 text-marine rounded-full px-2 py-0.5 text-[0.65rem] font-bold">
                    Popular
                  </span>
                ) : null}
              </div>
              <div className="text-muted-foreground grid gap-2 text-xs">
                <span className="flex items-start gap-2">
                  <CalendarDays size={14} className="text-marine mt-0.5 shrink-0" />
                  <span>{selectedDateLabel}</span>
                </span>
                <span className="flex items-start gap-2">
                  <Users size={14} className="text-marine mt-0.5 shrink-0" />
                  <span>{quantityLabel}</span>
                </span>
                <span className="flex items-start gap-2">
                  <MapPin size={14} className="text-marine mt-0.5 shrink-0" />
                  <span>{selectedLogisticsLabel}</span>
                </span>
              </div>
            </div>
          ) : null}
          {/* Loyalty points */}
          {(() => {
            const pts = Math.floor(pricing.primaryPrice * counts.adult * 10);
            if (pts <= 0) return null;
            return (
              <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-[var(--bg-warning)] px-3 py-1.5 text-xs font-semibold text-[var(--color-warning)]">
                <Trophy size={12} /> Earn <strong>{pts} SeaLand Club points</strong> with this
                booking
              </div>
            );
          })()}
        </div>

        {/* Step 1: Guests pill */}
        <div className="mb-2">
          <button
            type="button"
            ref={guestsPillRef}
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${guestsOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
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
              className={`transition-transform ${guestsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Guests popup */}
          {guestsOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                  onClick={() => setGuestsOpen(false)}
                />
                <div style={{ ...guestsPos, zIndex: 100003 }}>
                  <div className="border-border bg-card w-72 rounded-lg border p-4 shadow-[var(--shadow-card)]">
                    {effectivePricingType === 'PER_HOUR' ? (
                      <div className="flex items-center justify-between py-2">
                        <div>
                          <span className="text-foreground font-semibold">Hours</span>
                          <span className="text-muted-foreground ml-1 text-xs">
                            (Minimum 1 hour)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border disabled:opacity-40"
                            disabled={counts.hours <= 1}
                            onClick={() => updateCount('hours', false)}
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-6 text-center font-bold">{counts.hours}</span>
                          <button
                            type="button"
                            className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border"
                            onClick={() => updateCount('hours', true)}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      guestTypes.map(({ type, label, sub, min }) => (
                        <div key={type} className="flex items-center justify-between py-2">
                          <div>
                            <span className="text-foreground font-semibold">{label}</span>
                            <span className="text-muted-foreground ml-1 text-xs">({sub})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border disabled:opacity-40"
                              disabled={counts[type] <= min}
                              onClick={() => updateCount(type, false)}
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-6 text-center font-bold">{counts[type]}</span>
                            <button
                              type="button"
                              className="border-border text-foreground flex h-8 w-8 items-center justify-center rounded-full border"
                              onClick={() => updateCount(type, true)}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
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
        </div>

        {/* Step 2: Date pill */}
        <div className="mb-2">
          <button
            type="button"
            ref={datePillRef}
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${dateOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
            onClick={() => {
              const opening = !dateOpen;
              setDateOpen(opening);
              setGuestsOpen(false);
              setLangOpen(false);
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span className="flex-1 text-left">
              {bookDate
                ? new Date(bookDate + 'T00:00:00').toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : 'Select date'}
            </span>
            <ChevronDown
              size={16}
              className={`transition-transform ${dateOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {dateOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 100002 }}
                  onClick={() => setDateOpen(false)}
                />
                <div style={{ ...datePos, zIndex: 100003 }}>
                  <div className="border-border bg-card w-72 overflow-hidden rounded-lg border shadow-[var(--shadow-card)]">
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
        </div>

        {/* Step 3: Language pill */}
        <div className="mb-4">
          <button
            type="button"
            ref={langPillRef}
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${langOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
            disabled={availableLanguages.length === 0}
            onClick={() => {
              if (availableLanguages.length === 0) return;
              const opening = !langOpen;
              setLangOpen(opening);
              setGuestsOpen(false);
              setDateOpen(false);
            }}
          >
            <Languages size={16} className="text-marine" />
            <span className="flex-1 text-left">
              {selectedLang || availableLanguages[0] || 'Language not specified'}
            </span>
            <ChevronDown
              size={16}
              className={`transition-transform ${langOpen ? 'rotate-180' : ''}`}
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
                <div style={{ ...langPos, zIndex: 100003 }}>
                  <div className="border-border bg-card w-52 overflow-hidden rounded-lg border shadow-[var(--shadow-card)]">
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
                          className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${active ? 'bg-marine/5 font-bold' : 'hover:bg-muted/50 font-medium'}`}
                        >
                          <span>{lang}</span>
                          {active && <Check size={14} strokeWidth={3} className="text-marine" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>,
              document.body
            )}
        </div>

        {/* Check Availability CTA */}
        {!availabilityChecked && (
          <div>
            <button
              type="button"
              className="bg-marine hover:bg-marine/90 w-full rounded-lg py-3 text-base font-bold text-white shadow-md transition-colors"
              disabled={availabilityChecking}
              onClick={onAvailabilityCheck}
            >
              {availabilityChecking ? 'Checking availability...' : 'Check Availability'}
            </button>
          </div>
        )}

        <div className="mt-4">
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                {availabilityChecked ? 'Live total' : 'Estimated total'}
              </span>
              {!availabilityChecked ? (
                <span className="text-muted-foreground text-xs">Check availability to confirm</span>
              ) : null}
            </div>
            <div className="grid gap-2">
              {breakdown.rows.map((row) => (
                <div key={row.id} className="flex justify-between gap-3 text-sm">
                  <span className={row.muted ? 'text-muted-foreground' : 'text-foreground'}>
                    {row.label}
                  </span>
                  <span
                    className={
                      row.muted ? 'font-semibold text-[var(--color-success)]' : 'font-semibold'
                    }
                  >
                    {row.muted && row.amount === 0 ? 'Free' : formatPrice(row.amount)}
                  </span>
                </div>
              ))}
              {breakdown.rows.length === 0 ? (
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-foreground">
                    {activeOption?.title || vm.identity.title}
                  </span>
                  <span className="font-semibold">{formatPrice(pricing.primaryPrice)}</span>
                </div>
              ) : null}
            </div>
            <div className="border-border text-foreground mt-3 flex justify-between border-t pt-3 text-base font-black">
              <span>Total</span>
              <span>{formatPrice(breakdown.totalPrice)}</span>
            </div>
          </div>
        </div>

        {/* Trust signals */}
        {trustSignals.length > 0 ? (
          <div className="border-border mt-4 flex flex-col gap-2 border-t pt-4">
            {trustSignals.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-lg bg-[var(--bg-success)]/80 p-3"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-success)] text-[var(--color-success)]">
                  <Check size={14} strokeWidth={2.5} />
                </span>
                <div>
                  <span className="text-foreground block text-sm font-semibold">{item.title}</span>
                  <span className="text-muted-foreground text-xs">{item.sub}</span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Plan your adventure links */}
      <div className="border-border bg-card mt-4 rounded-lg border p-4">
        <p className="text-foreground mb-2 text-sm font-bold">Plan your adventure:</p>
        <Link
          href="/contact-us"
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors"
        >
          <MessageCircle size={17} /> Contact Operator
        </Link>
        <button
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors"
          onClick={() => {
            navigator.clipboard?.writeText(
              typeof window !== 'undefined' ? window.location.href : ''
            );
            toast('Link copied!', 'success');
          }}
        >
          <LinkIcon size={17} /> Share tour
        </button>
      </div>
    </>
  );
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
