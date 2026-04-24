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
} from 'lucide-react';
import { DatePicker } from './DatePicker';
import { toast } from '@/components/Toast';
import type { TourPdpViewModel } from '../lib/pdp-view-model';
import type { BookingCounts, UseBookingSelectionResult } from '../hooks/useBookingSelection';

interface TourBookingSidebarProps {
  vm: TourPdpViewModel;
  booking: UseBookingSelectionResult;
  formatPrice: (n: number) => string;
  availabilityChecked: boolean;
  availabilityChecking?: boolean;
  onAvailabilityCheck: () => void | Promise<void>;
  onResetAvailability: () => void;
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
    totalPrice,
    addonsTotal,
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

  const effectivePricingType = activeOption?.pricingType || vm.pricing.pricingType;
  const activeDiscountPct = activeOption?.discountPct || 0;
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
        className="border-border bg-card rounded-2xl border p-6 shadow-[var(--shadow-card)]"
        data-booking-card
      >
        {/* Price header */}
        <div className="border-border mb-5 border-b pb-5">
          {vm.pricing.customTag && (
            <span className="bg-coral/10 text-coral mb-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold">
              {vm.pricing.customTag}
            </span>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-muted-foreground text-sm">From</span>
            {(() => {
              const base = activeOption
                ? activeOption.price
                : vm.pricing.adultPrice || vm.pricing.basePrice || 0;
              const disc = activeOption
                ? activeDiscountPct
                : vm.pricing.adultDiscount || vm.pricing.basePriceDiscount || 0;
              const finalPrice = disc > 0 ? base * (1 - disc / 100) : base;
              const otaP = vm.pricing.otaPrice || 0;
              return (
                <>
                  {otaP > 0 && otaP > finalPrice && (
                    <span className="text-muted-foreground text-sm line-through">
                      {formatPrice(otaP)} <span className="text-xs">on GYG</span>
                    </span>
                  )}
                  {disc > 0 && !otaP && (
                    <span className="text-muted-foreground text-sm line-through">
                      {formatPrice(base)}
                    </span>
                  )}
                  <span
                    className={`text-4xl font-black ${vm.pricing.isGroupPackage ? 'text-coral' : 'text-foreground'}`}
                  >
                    {formatPrice(finalPrice)}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {effectivePricingType === 'PER_GROUP'
                      ? '/ group'
                      : effectivePricingType === 'PER_VEHICLE'
                        ? '/ vehicle'
                        : effectivePricingType === 'PER_BOAT'
                          ? '/ boat'
                          : effectivePricingType === 'PER_TABLE'
                            ? '/ table'
                            : effectivePricingType === 'PER_PACKAGE'
                              ? '/ package'
                              : effectivePricingType === 'PER_HOUR'
                                ? '/ hour'
                                : '/ person'}
                  </span>
                  {otaP > 0 && otaP > finalPrice && (
                    <span className="ml-auto rounded-full bg-[var(--bg-success)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-success)]">
                      Save {Math.round((1 - finalPrice / otaP) * 100)}% direct
                    </span>
                  )}
                  {disc > 0 && !otaP && (
                    <span className="ml-auto rounded-full bg-[var(--bg-success)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-success)]">
                      SAVE {disc}%
                    </span>
                  )}
                </>
              );
            })()}
          </div>
          {/* Loyalty points */}
          {(() => {
            const base = activeOption ? activeOption.price : vm.pricing.adultPrice || 0;
            const pts = Math.floor(base * counts.adult * 10);
            if (pts <= 0) return null;
            return (
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-[var(--bg-warning)] px-3 py-1.5 text-xs font-semibold text-[var(--color-warning)]">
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
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${guestsOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
            onClick={() => {
              const opening = !guestsOpen;
              setGuestsOpen(opening);
              setDateOpen(false);
              setLangOpen(false);
            }}
          >
            <Users size={16} className="text-marine" />
            <span className="flex-1 text-left">
              {effectivePricingType === 'PER_HOUR'
                ? `${counts.hours} hour${counts.hours !== 1 ? 's' : ''}`
                : `Adult x ${counts.adult}${counts.child > 0 ? `, Child x ${counts.child}` : ''}${counts.infant > 0 ? `, Infant x ${counts.infant}` : ''}`}
            </span>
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
                  <div className="border-border bg-card w-72 rounded-2xl border p-4 shadow-[var(--shadow-card)]">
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
                      className="bg-marine hover:bg-marine/90 mt-3 w-full rounded-xl py-2.5 text-sm font-bold text-white transition-colors"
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
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${dateOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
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
                  <div className="border-border bg-card w-72 overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]">
                    <DatePicker
                      value={bookDate}
                      min={dateMin}
                      max={dateMax}
                      blackoutDates={dateBlackouts}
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
            className={`focus-visible:ring-marine/40 flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none ${langOpen ? 'border-marine bg-marine/5' : 'border-border hover:border-marine/50 bg-card'}`}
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
                  <div className="border-border bg-card w-52 overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]">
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
              className="bg-marine hover:bg-marine/90 w-full rounded-xl py-3 text-base font-bold text-white shadow-md transition-colors"
              disabled={availabilityChecking}
              onClick={onAvailabilityCheck}
            >
              {availabilityChecking ? 'Checking availability...' : 'Check Availability'}
            </button>
          </div>
        )}

        {/* Price breakdown + CTAs (revealed after availability check) */}
        {availabilityChecked && (
          <div className="mt-4">
            {/* Price breakdown */}
            <div className="bg-muted/30 mb-4 rounded-xl p-4">
              {effectivePricingType === 'PER_GROUP' ? (
                <div className="flex justify-between text-sm">
                  <span>{activeOption?.title || vm.identity.title}</span>
                  <span className="font-bold">
                    {formatPrice(
                      activeOption?.price || vm.pricing.basePrice || vm.pricing.fromPrice
                    )}
                  </span>
                </div>
              ) : effectivePricingType === 'PER_HOUR' ? (
                <div className="flex justify-between text-sm">
                  <span>
                    {counts.hours} hour{counts.hours !== 1 ? 's' : ''} x{' '}
                    {formatPrice(activeOption?.price || vm.pricing.basePrice || 0)}
                  </span>
                  <span>
                    {formatPrice(counts.hours * (activeOption?.price || vm.pricing.basePrice || 0))}
                  </span>
                </div>
              ) : (
                <>
                  {counts.adult > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>
                        {counts.adult} Adult{counts.adult !== 1 ? 's' : ''} x{' '}
                        {formatPrice(activeOption?.price || vm.pricing.adultPrice || 0)}
                      </span>
                      <span>
                        {formatPrice(
                          counts.adult * (activeOption?.price || vm.pricing.adultPrice || 0)
                        )}
                      </span>
                    </div>
                  )}
                  {counts.child > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>
                        {counts.child} Child{counts.child !== 1 ? 'ren' : ''} x{' '}
                        {formatPrice(activeOption?.childPrice || vm.pricing.childPrice || 0)}
                      </span>
                      <span>
                        {formatPrice(
                          counts.child * (activeOption?.childPrice || vm.pricing.childPrice || 0)
                        )}
                      </span>
                    </div>
                  )}
                  {counts.infant > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>
                        {counts.infant} Infant{counts.infant !== 1 ? 's' : ''}
                      </span>
                      <span className="text-[var(--color-success)]">
                        {activeOption?.infantPrice
                          ? formatPrice(activeOption.infantPrice * counts.infant)
                          : 'Free'}
                      </span>
                    </div>
                  )}
                </>
              )}
              {addonsTotal > 0 && (
                <div className="flex justify-between text-sm">
                  <span>Extras</span>
                  <span>+{formatPrice(addonsTotal)}</span>
                </div>
              )}
              <div className="border-border text-foreground mt-3 flex justify-between border-t pt-3 text-base font-black">
                <span>Total</span>
                <span>
                  {formatPrice(totalPrice || vm.pricing.adultPrice || vm.pricing.basePrice || 0)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Trust signals */}
        {trustSignals.length > 0 ? (
          <div className="border-border mt-5 flex flex-col gap-2 border-t pt-5">
            {trustSignals.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl bg-[var(--bg-success)]/80 p-3"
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
      <div className="border-border bg-card mt-4 rounded-2xl border p-4">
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
