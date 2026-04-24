'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import ItineraryMap from '@/components/maps/ItineraryMap';
import MeetingPointMap from '@/components/maps/MeetingPointMap';
import { toast } from '@/components/Toast';
import { useHeaderOffset } from '@/hooks/useHeaderOffset';

// ─── Extracted components ────────────────────────────────────────────────────
import { TourPageHeader } from './components/TourPageHeader';
import { TourMediaGallery } from './components/TourMediaGallery';
import { TourBookingSidebar } from './components/TourBookingSidebar';
import { TourStickyMobileBar } from './components/TourStickyMobileBar';
import { TourPdpLayout } from './components/TourPdpLayout';
import { TourSectionShell } from './components/TourSectionShell';
import { TourOptionsSection } from './components/TourOptionsSection';
import type { OptionAvailabilityUiState } from './components/TourOptionsSection';
import { TourReviewsSection } from './components/TourReviewsSection';
import { TourSimilarExperiencesSection } from './components/TourSimilarExperiencesSection';
import { TourValueSummary } from './components/TourValueSummary';
import { TourHighlightsSection } from './components/TourHighlightsSection';
import { TourDescriptionSection } from './components/TourDescriptionSection';
import { TourIncludesExcludesSection } from './components/TourIncludesExcludesSection';
import { TourItinerarySection } from './components/TourItinerarySection';
import { TourMeetingSection } from './components/TourMeetingSection';
import { TourImportantInfoSection } from './components/TourImportantInfoSection';
import { TourPdpLoading, TourPdpNotFound } from './components/TourPdpEmptyStates';
import { VideoModal } from './components/VideoModal';
import { humanizeLabel } from './components/pdpUtils';
import { ReviewLightbox } from './components/ReviewLightbox';
import { ShareModal } from './components/ShareModal';
import { getSectionPresence } from './lib/pdp-view-model';
import {
  calculatePdpBookingTotal,
  validateBooking,
  buildCartPayload,
  resolvePdpOptionPricing,
} from './lib/pdp-booking';

// ─── Hooks ──────────────────────────────────────────────────────────────────
import { useTourPdpViewModel } from './hooks/useTourPdpViewModel';
import { useBookingSelection } from './hooks/useBookingSelection';
import { useTourReviews } from './hooks/useTourReviews';

import { Clock, Check, Info, Headphones } from 'lucide-react';

interface TourDetailClientProps {
  initialTour?: Record<string, unknown>;
}

interface AvailabilityApiOption extends OptionAvailabilityUiState {
  optionId: string;
}

interface AvailabilityApiDay {
  date: string;
  options?: AvailabilityApiOption[];
}

interface DateAvailabilityUiState {
  available: boolean;
  firstAvailableOptionId: string | null;
  optionAvailability: Record<string, OptionAvailabilityUiState>;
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

function minDateKey(left: string, right: string | null) {
  return right && right < left ? right : left;
}

function isAvailabilityAvailable(availability: OptionAvailabilityUiState | null | undefined) {
  return Boolean(
    availability &&
    availability.status !== 'blocked' &&
    availability.status !== 'soldout' &&
    availability.availableSlots > 0
  );
}

function normalizeAvailabilityDay(
  day: AvailabilityApiDay | null | undefined
): DateAvailabilityUiState {
  const optionAvailability = Object.fromEntries(
    (day?.options ?? []).map((option) => [
      option.optionId,
      {
        status: option.status,
        availableSlots: option.availableSlots,
        note: option.note,
      } satisfies OptionAvailabilityUiState,
    ])
  );
  const firstAvailableOption = (day?.options ?? []).find((option) =>
    isAvailabilityAvailable(option)
  );

  return {
    available: Boolean(firstAvailableOption),
    firstAvailableOptionId: firstAvailableOption?.optionId ?? null,
    optionAvailability,
  };
}

function normalizeDateAvailabilityResponse(snapshot: { availability?: AvailabilityApiDay[] }) {
  return Object.fromEntries(
    (snapshot.availability ?? []).map((day) => [day.date, normalizeAvailabilityDay(day)])
  );
}

export default function TourDetailClient({ initialTour }: TourDetailClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useCart();
  const { user } = useAuth();

  const uiText = useCallback(
    (key: string, fallback: string) => {
      const raw = t(key);
      if (!raw || raw === key) return fallback;
      return humanizeLabel(raw);
    },
    [t]
  );

  // ─── Data & Booking Hooks ──────────────────────────────────────────────────
  const { vm, loading, allTours } = useTourPdpViewModel(t, initialTour);
  const booking = useBookingSelection(vm);
  const {
    activeOption,
    bookDate,
    dateMax,
    dateMin,
    selectedLang,
    selectedTime,
    setBookDate,
    setSelectedLang,
    setSelectedOptionIdx,
    setSelectedTime,
  } = booking;

  // ─── Availability state (lifted for cross-component sharing) ───────────────
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [availabilityChecking, setAvailabilityChecking] = useState(false);
  const [optionAvailability, setOptionAvailability] = useState<
    Record<string, OptionAvailabilityUiState>
  >({});
  const [dateAvailability, setDateAvailability] = useState<Record<string, DateAvailabilityUiState>>(
    {}
  );
  const [dateAvailabilityLoading, setDateAvailabilityLoading] = useState(false);
  const loadedDateAvailabilityRanges = useRef<Set<string>>(new Set());
  const primedInitialAvailabilityTourId = useRef<string | null>(null);

  useEffect(() => {
    setAvailabilityChecked(false);
    setOptionAvailability({});
  }, [bookDate]);

  useEffect(() => {
    loadedDateAvailabilityRanges.current.clear();
    primedInitialAvailabilityTourId.current = null;
    setDateAvailability({});
  }, [vm?.identity.id]);

  const dateAvailabilityMap = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(dateAvailability).map(([dateKey, state]) => [dateKey, state.available])
      ),
    [dateAvailability]
  );
  const activeDateOptionAvailability = useMemo(
    () => dateAvailability[bookDate]?.optionAvailability ?? optionAvailability,
    [bookDate, dateAvailability, optionAvailability]
  );

  const loadDateAvailabilityRange = useCallback(
    async (from: string, to: string) => {
      if (!vm?.identity.id || from > to) return {};

      const rangeKey = `${from}:${to}`;
      if (loadedDateAvailabilityRanges.current.has(rangeKey)) {
        return {};
      }

      setDateAvailabilityLoading(true);
      try {
        const params = new URLSearchParams({ from, to });
        const response = await fetch(`/api/tours/${vm.identity.id}/availability?${params}`, {
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('Date availability check failed');
        }

        const snapshot = (await response.json()) as { availability?: AvailabilityApiDay[] };
        const nextAvailability = normalizeDateAvailabilityResponse(snapshot);
        loadedDateAvailabilityRanges.current.add(rangeKey);
        setDateAvailability((current) => ({ ...current, ...nextAvailability }));
        return nextAvailability;
      } catch {
        return {};
      } finally {
        setDateAvailabilityLoading(false);
      }
    },
    [vm?.identity.id]
  );

  const selectOptionById = useCallback(
    (optionId: string | null) => {
      if (!optionId || !vm) return;
      const optionIndex = vm.options.findIndex((option) => option.id === optionId);
      if (optionIndex >= 0) {
        setSelectedOptionIdx(optionIndex);
      }
    },
    [setSelectedOptionIdx, vm]
  );

  const handleDateCalendarRangeChange = useCallback(
    (from: string, to: string) => {
      const boundedFrom = from < dateMin ? dateMin : from;
      const boundedTo = minDateKey(to, dateMax);
      if (boundedFrom > boundedTo) return;
      void loadDateAvailabilityRange(boundedFrom, boundedTo);
    },
    [dateMax, dateMin, loadDateAvailabilityRange]
  );

  useEffect(() => {
    if (!vm?.identity.id || primedInitialAvailabilityTourId.current === vm.identity.id) return;

    let cancelled = false;
    const rangeEnd = minDateKey(addDaysToDateKey(dateMin, 89), dateMax);

    void loadDateAvailabilityRange(dateMin, rangeEnd).then((loadedAvailability) => {
      if (cancelled || primedInitialAvailabilityTourId.current === vm.identity.id) return;

      const firstAvailableDate = Object.entries(loadedAvailability)
        .filter(([, state]) => state.available)
        .sort(([left], [right]) => left.localeCompare(right))[0];

      if (firstAvailableDate) {
        const [dateKey, state] = firstAvailableDate;
        setBookDate(dateKey);
        selectOptionById(state.firstAvailableOptionId);
      }

      primedInitialAvailabilityTourId.current = vm.identity.id;
    });

    return () => {
      cancelled = true;
    };
  }, [dateMax, dateMin, loadDateAvailabilityRange, selectOptionById, setBookDate, vm?.identity.id]);

  useEffect(() => {
    const dayAvailability = dateAvailability[bookDate];
    if (!dayAvailability?.available) return;

    const activeOptionAvailability = activeOption
      ? dayAvailability.optionAvailability[activeOption.id]
      : null;

    if (!isAvailabilityAvailable(activeOptionAvailability)) {
      selectOptionById(dayAvailability.firstAvailableOptionId);
      setSelectedTime(null);
      setSelectedLang(null);
    }
  }, [
    activeOption,
    bookDate,
    dateAvailability,
    selectOptionById,
    setSelectedLang,
    setSelectedTime,
  ]);

  const handleAvailabilityCheck = useCallback(async () => {
    if (!vm?.identity.id || availabilityChecking) return;

    setAvailabilityChecking(true);
    try {
      const params = new URLSearchParams({
        from: bookDate,
        to: bookDate,
      });
      const response = await fetch(`/api/tours/${vm.identity.id}/availability?${params}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Availability check failed');
      }

      const snapshot = (await response.json()) as {
        availability?: AvailabilityApiDay[];
      };
      const day = snapshot.availability?.[0];
      const dayAvailability = normalizeAvailabilityDay(day);
      const nextOptionAvailability = dayAvailability.optionAvailability;
      setOptionAvailability(nextOptionAvailability);
      if (day?.date) {
        setDateAvailability((current) => ({ ...current, [day.date]: dayAvailability }));
      }

      const activeOptionAvailability = activeOption
        ? nextOptionAvailability[activeOption.id]
        : null;
      const activeOptionUnavailable = !isAvailabilityAvailable(activeOptionAvailability);

      if (!dayAvailability.available) {
        setAvailabilityChecked(true);
        toast(
          uiText(
            'no_options_available_for_date',
            'No tour options are available for this date. Please choose another date.'
          ),
          'warning'
        );
        return;
      }

      let optionForDefaults = activeOption;
      if (activeOptionUnavailable && vm.options.length > 0) {
        const firstAvailableIndex = vm.options.findIndex((option) => {
          const availability = nextOptionAvailability[option.id];
          return isAvailabilityAvailable(availability);
        });

        if (firstAvailableIndex >= 0) {
          optionForDefaults = vm.options[firstAvailableIndex] ?? activeOption;
          setSelectedOptionIdx(firstAvailableIndex);
          setSelectedTime(optionForDefaults?.timeSlots[0] ?? null);
          setSelectedLang(optionForDefaults?.languages[0] ?? null);
          toast(
            uiText(
              'selected_option_unavailable',
              'Selected option is not available for this date. We selected the next available option.'
            ),
            'info'
          );
        }
      }

      setAvailabilityChecked(true);
      if (!selectedTime && optionForDefaults?.timeSlots.length) {
        setSelectedTime(optionForDefaults.timeSlots[0]);
      }
      if (!selectedLang && optionForDefaults?.languages.length) {
        setSelectedLang(optionForDefaults.languages[0]);
      }
      // Scroll to options section after render
      setTimeout(() => {
        document.getElementById('options')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      toast(
        uiText('availability_check_failed', 'Availability could not be checked. Please try again.'),
        'error'
      );
    } finally {
      setAvailabilityChecking(false);
    }
  }, [
    activeOption,
    availabilityChecking,
    bookDate,
    selectedLang,
    selectedTime,
    setSelectedLang,
    setSelectedOptionIdx,
    setSelectedTime,
    uiText,
    vm,
  ]);

  // ─── Reviews hook ─────────────────────────────────────────────────────────
  const reviews = useTourReviews(vm?.identity.id ?? null, vm?.reviews);

  // ─── Share modal state ─────────────────────────────────────────────────────
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  // ─── Map state ─────────────────────────────────────────────────────────────
  const [loadedItineraryMapKey, setLoadedItineraryMapKey] = useState<string | null>(null);

  // ─── Itinerary animation ref ───────────────────────────────────────────────
  const itineraryRef = useRef<HTMLDivElement>(null);

  // ─── Body scroll lock ─────────────────────────────────────────────────────
  useEffect(() => {
    const anyOpen =
      reviews.reviewLightboxOpen ||
      shareModalOpen ||
      videoModalOpen ||
      booking.guestsOpen ||
      booking.dateOpen ||
      booking.langOpen;
    if (anyOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    reviews.reviewLightboxOpen,
    shareModalOpen,
    videoModalOpen,
    booking.guestsOpen,
    booking.dateOpen,
    booking.langOpen,
  ]);

  // ─── Header offset measurement ────────────────────────────────────────────
  useHeaderOffset();

  // ─── Escape for overlays ──────────────────────────────────────────────────
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShareModalOpen(false);
      reviews.closeReviewLightbox();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [reviews]);

  // ─── Itinerary animation ─────────────────────────────────────────────────
  useEffect(() => {
    if (!itineraryRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).style.opacity = '1';
            (entry.target as HTMLElement).style.transform = 'translateY(0)';
          }
        });
      },
      { threshold: 0.15 }
    );
    const steps = itineraryRef.current.querySelectorAll('[data-itinerary-step]');
    steps.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [vm]);

  // ─── Google Maps data (must be before conditional returns) ────────────────
  const normalizedStops = useMemo(() => vm?.itinerary ?? [], [vm]);
  const normalizedMeetingPts = useMemo(() => vm?.logistics.meetingPoints ?? [], [vm]);
  const itineraryMapStops = useMemo(
    () =>
      normalizedStops
        .filter((stop) => stop.coords)
        .map((stop) => ({
          title: stop.title,
          description: stop.description,
          duration: stop.duration,
          lat: stop.coords![0],
          lng: stop.coords![1],
        })),
    [normalizedStops]
  );
  const itineraryMapKey = useMemo(
    () =>
      itineraryMapStops
        .map((stop) => `${stop.title}:${stop.lat.toFixed(6)},${stop.lng.toFixed(6)}`)
        .join('|'),
    [itineraryMapStops]
  );

  // ─── Booking handler ─────────────────────────────────────────────────────
  // ─── Booking handler with explicit option index (bypasses stale state) ───
  const handleBookingForOption = useCallback(
    async (optionIdx: number): Promise<boolean> => {
      if (!vm) return false;
      const option = vm.options[optionIdx];
      const selectedAvailability = option ? optionAvailability[option.id] : null;

      if (
        selectedAvailability &&
        (selectedAvailability.status === 'blocked' ||
          selectedAvailability.status === 'soldout' ||
          selectedAvailability.availableSlots <= 0)
      ) {
        toast(
          selectedAvailability.note ||
            uiText('option_not_available_for_date', 'This option is not available for this date.'),
          'warning'
        );
        return false;
      }

      const optionPricingType = option?.pricingType || vm.pricing.pricingType;
      const optionPricing = resolvePdpOptionPricing(vm, option ?? null);
      const resolvedTime =
        option?.timeSlots && booking.selectedTime && option.timeSlots.includes(booking.selectedTime)
          ? booking.selectedTime
          : (option?.timeSlots[0] ?? null);
      const resolvedLanguage =
        option?.languages &&
        booking.selectedLang &&
        (option.languages.length === 0 || option.languages.includes(booking.selectedLang))
          ? booking.selectedLang
          : (option?.languages[0] ?? booking.selectedLang);
      const resolvedBooking = {
        ...booking,
        activeOption: option ?? null,
        selectedOptionIdx: optionIdx,
        selectedTime: resolvedTime,
        selectedLang: resolvedLanguage,
      };

      const validation = validateBooking(vm, resolvedBooking);
      if (!validation.valid) {
        toast(uiText(validation.errorKey!, validation.errorFallback!), 'warning');
        return false;
      }

      const { totalPrice: optionTotal } = calculatePdpBookingTotal({
        vm,
        option: option ?? null,
        counts: booking.counts,
        selectedAddons: booking.selectedAddons,
      });
      const payload = {
        ...buildCartPayload(vm, {
          ...resolvedBooking,
          totalPrice: optionTotal,
        }),
        price: optionPricing.primaryPrice,
        pricingType: optionPricingType,
        total: optionTotal,
      };
      const success = await addToCart(payload as any);
      if (success) toast(uiText('added_to_cart', 'Added to cart!'), 'success');
      return success;
    },
    [vm, booking, addToCart, uiText, optionAvailability]
  );

  // ─── Share helpers ────────────────────────────────────────────────────────
  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : '';
  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [currentUrl]);

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════════

  if (loading) {
    return <TourPdpLoading message={uiText('loading', 'Loading experience...')} />;
  }

  if (!vm) {
    return <TourPdpNotFound />;
  }

  // Section presence
  const sp = getSectionPresence(vm);

  const tourOptions = vm.options;
  const wishlisted = isInWishlist(vm.identity.id);
  const selectOptionForPdp = (id: string, time?: string | null) => {
    const idx = tourOptions.findIndex((option) => option.id === id);
    if (idx === -1) return;

    const option = tourOptions[idx];
    booking.setSelectedOptionIdx(idx);
    booking.setSelectedTime(
      time ??
        (booking.activeOption?.id === id && booking.selectedTime
          ? booking.selectedTime
          : (option.timeSlots[0] ?? null))
    );
    booking.setSelectedLang(
      option.languages.length > 0
        ? option.languages.includes(booking.selectedLang ?? '')
          ? booking.selectedLang
          : option.languages[0]
        : null
    );
  };

  // Package inclusions (stub — feature pending API support)
  const packageToursList: any[] = [];

  // Itinerary items for ItinerarySection
  const itineraryItems = vm.itinerary.map((item) => ({
    title: item.title,
    description: item.description,
    duration: item.duration,
    label: item.label,
    coords: item.coords,
  }));

  // Review stats
  const avgRating =
    reviews.rawReviews.length > 0
      ? (
          reviews.rawReviews.reduce((s: number, r: any) => s + (r.overallRating || 0), 0) /
          reviews.rawReviews.length
        ).toFixed(1)
      : vm.trust.rating;

  return (
    <div className="tour-pdp-shell mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
      {/* ─── Header: Breadcrumbs + Title + Trust Row + Actions ─── */}
      <TourPageHeader
        identity={vm.identity}
        trust={vm.trust}
        pricing={vm.pricing}
        media={vm.media}
        summary={vm.summary}
        wishlisted={wishlisted}
        onToggleWishlist={() => toggleWishlist(vm.identity.id)}
        onShareClick={() => setShareModalOpen(true)}
        onVideoClick={() => setVideoModalOpen(true)}
        uiText={uiText}
      />

      {/* ─── Hero Media Gallery ─── */}
      <TourMediaGallery media={vm.media} title={vm.identity.title} uiText={uiText} />

      <VideoModal
        open={videoModalOpen}
        videoUrl={vm.media.videoUrl || ''}
        onClose={() => setVideoModalOpen(false)}
      />

      {/* ─── Two-column Layout ─── */}
      <TourPdpLayout
        sidebar={
          <TourBookingSidebar
            vm={vm}
            booking={booking}
            formatPrice={formatPrice}
            availabilityChecked={availabilityChecked}
            availabilityChecking={availabilityChecking}
            onAvailabilityCheck={handleAvailabilityCheck}
            onResetAvailability={() => setAvailabilityChecked(false)}
            availableDates={dateAvailabilityMap}
            dateAvailabilityLoading={dateAvailabilityLoading}
            onDateCalendarRangeChange={handleDateCalendarRangeChange}
            optionAvailability={activeDateOptionAvailability}
            uiText={uiText}
          />
        }
      >
        {/* ─── Trust Meta + Quick Facts ─── */}
        <TourValueSummary
          summary={vm.summary}
          highlights={vm.content.highlights}
          aboutActivityItems={vm.content.aboutActivityItems}
          activeOption={booking.activeOption}
          uiText={uiText}
        />

        {/* ─── Activity Overview ─── */}
        {/* ─── Tour Options (revealed after Check Availability) ─── */}
        {sp.options && availabilityChecked && (
          <TourOptionsSection
            vm={vm}
            options={tourOptions}
            counts={booking.counts}
            selectedTime={booking.selectedTime}
            selectedLanguage={booking.selectedLang}
            formatPrice={formatPrice}
            availabilityChecked={availabilityChecked}
            optionAvailability={optionAvailability}
            selectedOptionId={booking.activeOption?.id ?? null}
            selectedDate={bookDate}
            onSelectOption={(id) => {
              selectOptionForPdp(id);
            }}
            onSelectTime={(id, time) => {
              selectOptionForPdp(id, time);
            }}
            onAddToCart={(id) => {
              selectOptionForPdp(id);
              const idx = tourOptions.findIndex((o) => o.id === id);
              if (idx !== -1) {
                void handleBookingForOption(idx);
              }
            }}
            onBookNow={(id) => {
              selectOptionForPdp(id);
              const idx = tourOptions.findIndex((o) => o.id === id);
              if (idx !== -1) {
                void handleBookingForOption(idx).then((success) => {
                  if (success) router.push('/checkout');
                });
              }
            }}
          />
        )}

        {/* ─── Highlights ─── */}
        {vm.content.highlights.length > 0 && (
          <TourHighlightsSection highlights={vm.content.highlights} uiText={uiText} />
        )}

        {/* ─── Full Description ─── */}
        {vm.content.descriptionHtml && (
          <TourDescriptionSection descriptionHtml={vm.content.descriptionHtml} uiText={uiText} />
        )}

        {/* ─── Includes / Excludes ─── */}
        {(vm.content.inclusions.length > 0 || vm.content.exclusions.length > 0) && (
          <TourIncludesExcludesSection
            inclusions={vm.content.inclusions}
            exclusions={vm.content.exclusions}
            uiText={uiText}
          />
        )}

        {/* ─── Itinerary ─── */}
        {sp.itinerary && (
          <TourItinerarySection
            steps={itineraryItems}
            mapNode={
              itineraryMapStops.length > 0 ? (
                <ItineraryMap
                  stops={itineraryMapStops}
                  onLoad={() => setLoadedItineraryMapKey(itineraryMapKey)}
                />
              ) : null
            }
            itineraryRef={itineraryRef}
            mapLoaded={itineraryMapStops.length > 0 && loadedItineraryMapKey === itineraryMapKey}
            uiText={uiText}
          />
        )}

        {/* ─── Package Inclusions ─── */}
        {sp.packageInclusions && packageToursList.length > 0 && (
          <section className="border-border mb-10 border-b pb-10">
            <h3 className="text-foreground mb-4 text-lg font-bold">
              {uiText('tours_included_in_package', 'Tours included in this combo')}
            </h3>
            <div className="flex flex-col gap-3">
              {packageToursList.map((pt: any) => (
                <Link
                  href={`/tours/${pt.slug || pt.id}`}
                  key={pt.id}
                  className="border-border hover:bg-muted/30 flex items-center gap-3 rounded-lg border p-3 transition-colors"
                >
                  <Image
                    src={pt.image || pt.mainImage}
                    alt={pt.title}
                    className="h-[60px] w-[60px] shrink-0 rounded-md object-cover"
                    width={60}
                    height={60}
                    style={{ objectFit: 'cover' }}
                    unoptimized
                  />
                  <div>
                    <div className="text-foreground font-semibold">{pt.title}</div>
                    <span className="text-muted-foreground flex items-center gap-1 text-sm">
                      <Clock size={14} /> {pt.duration} &bull;{' '}
                      <span className="line-through">{formatPrice(pt.price || pt.basePrice)}</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ─── Important Information ─── */}
        {sp.important && (
          <TourImportantInfoSection
            whatToBring={vm.content.important.whatToBring}
            notAllowed={vm.content.important.notAllowed}
            notSuitableFor={vm.content.important.notSuitableFor}
            knowBeforeYouGo={vm.content.important.knowBeforeYouGo}
            uiText={uiText}
          />
        )}

        {/* ─── Meeting Point ─── */}
        {sp.meeting && (
          <TourMeetingSection
            meetingInfo={{
              meetingType: vm.logistics.meetingMode,
              pickupDetails: vm.logistics.pickupSummary ?? undefined,
              arrivalGuidance: vm.logistics.arrivalGuidance ?? undefined,
              pickupTimingNote: vm.logistics.pickupTimingNote ?? undefined,
              pickupConfirmationNote: vm.logistics.pickupConfirmationNote ?? undefined,
              dropoffDetails: vm.logistics.dropoffDetails ?? undefined,
              meetingPointPhotoUrl: vm.logistics.meetingPointPhotoUrl ?? undefined,
              pickupAreas: vm.logistics.pickupAreas.map((area) => ({
                label: area.label,
                address: area.address,
                note: area.note,
              })),
              meetingPoints: vm.logistics.meetingPoints.map((mp) => ({
                address: mp.address,
                instructions: mp.instructions ?? undefined,
                lat: mp.lat ?? undefined,
                lng: mp.lng ?? undefined,
              })),
            }}
            meetingMapNode={
              normalizedMeetingPts.length > 0 ? (
                <MeetingPointMap
                  points={normalizedMeetingPts
                    .filter((mp) => mp.lat != null && mp.lng != null)
                    .map((mp) => ({
                      address: mp.address,
                      instructions: mp.instructions ?? undefined,
                      lat: mp.lat!,
                      lng: mp.lng!,
                    }))}
                />
              ) : null
            }
            uiText={uiText}
          />
        )}

        {/* ─── Guide Options ─── */}
        {sp.guideOptions && (
          <TourSectionShell
            id="guide"
            title={uiText('guide_options', 'Guide options')}
            icon={<Check size={22} />}
          >
            <div className="border-border rounded-lg border p-4">
              {vm.guideInfo.inPersonType === 'OFFICIAL' && (
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-[var(--bg-success)] px-4 py-2.5 text-sm font-semibold text-[var(--color-success)]">
                  <Check size={18} /> {uiText('official_guide', 'Official guide available')}
                </div>
              )}
              {vm.guideInfo.supportedLangs.some((l) => l.inPerson) && (
                <div className="mb-3">
                  <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                    In-person guide
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {vm.guideInfo.supportedLangs
                      .filter((l) => l.inPerson)
                      .map((lang, i) => (
                        <span
                          key={i}
                          className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                        >
                          {lang.language}
                        </span>
                      ))}
                  </div>
                </div>
              )}
              {vm.guideInfo.supportedLangs.some((l) => l.audio) && (
                <div className="mb-3">
                  <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                    Audio guide
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {vm.guideInfo.supportedLangs
                      .filter((l) => l.audio)
                      .map((lang, i) => (
                        <span
                          key={i}
                          className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                        >
                          {lang.language}
                        </span>
                      ))}
                  </div>
                </div>
              )}
              {vm.guideInfo.supportedLangs.some((l) => l.written) && (
                <div>
                  <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
                    Written guide
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {vm.guideInfo.supportedLangs
                      .filter((l) => l.written)
                      .map((lang, i) => (
                        <span
                          key={i}
                          className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                        >
                          {lang.language}
                        </span>
                      ))}
                  </div>
                </div>
              )}
              {sp.audioGuide &&
                (vm.audioGuide.description || vm.audioGuide.languages.length > 0) && (
                  <div className="border-border mt-4 border-t pt-4">
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <Headphones size={16} className="text-muted-foreground" />
                      {uiText('audio_guide', 'Audio guide')}
                    </div>
                    {vm.audioGuide.description && (
                      <p className="text-muted-foreground mb-3 text-sm">
                        {vm.audioGuide.description}
                      </p>
                    )}
                    {vm.audioGuide.languages.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {vm.audioGuide.languages.map((lang, i) => (
                          <span
                            key={i}
                            className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
            </div>
          </TourSectionShell>
        )}

        {/* ─── FAQs & Policies ─── */}
        {sp.faqs && (
          <TourSectionShell
            id="faqs"
            title={uiText('faqs_policies', 'FAQs & policies')}
            icon={<Info size={22} />}
          >
            <div className="border-border bg-card overflow-hidden rounded-lg border">
              {vm.policyFaqs.map((item) => (
                <div key={item.q} className="border-border border-b p-4 last:border-b-0">
                  <div className="text-foreground mb-1 text-sm font-black">{item.q}</div>
                  <p className="m-0 text-sm leading-relaxed text-[var(--text-body)]">{item.a}</p>
                </div>
              ))}
            </div>
          </TourSectionShell>
        )}
      </TourPdpLayout>

      {/* ─── Phase 4: Reviews Section ─── */}
      <TourReviewsSection
        reviews={reviews.rawReviews}
        reviewCount={vm.trust.reviewCount}
        avgRating={avgRating}
        user={user}
        tourId={vm.identity.id}
        t={t}
        onOpenImages={(imgs, i) => reviews.openReviewImages(imgs, i)}
        onLoadMore={reviews.refreshRawReviews}
        onReviewSubmitted={reviews.refreshRawReviews}
      />

      {/* ─── Phase 4: Similar Experiences ─── */}
      <TourSimilarExperiencesSection
        allTours={allTours}
        currentId={vm.identity.id}
        currentCategory={vm.identity.categoryName || ''}
        currentLocation={vm.identity.locationName || ''}
        t={t}
      />

      {/* ─── Mobile Sticky Bottom Bar ─── */}
      <TourStickyMobileBar
        totalPrice={booking.totalPrice}
        fallbackPrice={vm.pricing.fromPrice}
        formatPrice={formatPrice}
      />

      {/* ─── Review Lightbox ─── */}
      <ReviewLightbox
        open={reviews.reviewLightboxOpen}
        images={reviews.reviewLightboxImages}
        currentIdx={reviews.reviewLightboxIdx}
        onClose={reviews.closeReviewLightbox}
        onSetIdx={reviews.setReviewLightboxIdx}
        swipeHandlers={reviews.reviewSwipe}
      />

      {/* ─── Share Modal ─── */}
      <ShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        currentUrl={currentUrl}
        title={vm.identity.title}
        copied={copied}
        onCopyLink={handleCopyLink}
        uiText={uiText}
      />

      {/* ─── WhatsApp Floating Button ─── */}
      {process.env.NEXT_PUBLIC_WHATSAPP_NUMBER && (
        <a
          href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-2xl transition-transform hover:scale-110 md:bottom-6"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      )}
    </div>
  );
}
