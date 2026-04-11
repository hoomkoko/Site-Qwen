'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { toursApi } from '@/lib/api-client';
import { normalizeItinerary, normalizeMeetingPoints } from '@/lib/map-utils';
import { GoogleMapsProvider } from '@/components/maps/GoogleMapWrapper';
import ItineraryMap from '@/components/maps/ItineraryMap';
import MeetingPointMap from '@/components/maps/MeetingPointMap';
import { toast } from '@/components/Toast';

// ─── New extracted components ────────────────────────────────────────────────
import { TourPageHeader } from './components/TourPageHeader';
import { TourMediaGallery } from './components/TourMediaGallery';
import { TourBookingSidebar } from './components/TourBookingSidebar';
import { TourStickyMobileBar } from './components/TourStickyMobileBar';
import { TourQuickFactsCard } from './components/TourQuickFactsCard';
import { TourPdpLayout } from './components/TourPdpLayout';

// ─── Existing section components ────────────────────────────────────────────
import { TourOptionsSection } from './components/TourOptionsSection';
import { SimilarToursSection } from './components/SimilarToursSection';
import {
  ActivityOverviewSection,
  ExperienceSection,
  ItinerarySection,
} from './components/ContentSections';
import {
  CustomerPhotosSection,
  ReviewsSummary,
  ReviewCard,
  ReviewComposer,
} from './components/ReviewComponents';
import { humanizeLabel } from './components/pdpUtils';
import { ReviewLightbox } from './components/ReviewLightbox';
import { ShareModal } from './components/ShareModal';
import { useTouchSwipe } from './hooks/useTouchSwipe';
import { getSectionPresence } from './lib/pdp-view-model';

// ─── New hooks ──────────────────────────────────────────────────────────────
import { useTourPdpViewModel } from './hooks/useTourPdpViewModel';
import { useBookingSelection } from './hooks/useBookingSelection';

import { MapPin, Check, SearchX, Info, Headphones, Clock } from 'lucide-react';

export default function TourDetailClient() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useCart();
  const { user, isAdmin } = useAuth();

  const paramId = params.id as string;

  const uiText = useCallback(
    (key: string, fallback: string) => {
      const raw = t(key);
      if (!raw || raw === key) return fallback;
      return humanizeLabel(raw);
    },
    [t]
  );

  // ─── Data & Booking Hooks ──────────────────────────────────────────────────
  const { vm, loading, allTours } = useTourPdpViewModel(t);
  const booking = useBookingSelection(vm);

  // ─── Raw reviews state for old components ─────────────────────────────────
  const [rawReviews, setRawReviews] = useState<any[]>([]);
  useEffect(() => {
    if (vm?._raw?.reviews) setRawReviews(vm._raw.reviews);
  }, [vm]);

  const refreshRawReviews = useCallback(async () => {
    const res = await toursApi.get(paramId);
    const fresh = res.tour || res;
    setRawReviews(fresh?.reviews || []);
  }, [paramId]);

  // ─── Review lightbox state ─────────────────────────────────────────────────
  const [reviewLightboxOpen, setReviewLightboxOpen] = useState(false);
  const [reviewLightboxImages, setReviewLightboxImages] = useState<string[]>([]);
  const [reviewLightboxIdx, setReviewLightboxIdx] = useState(0);

  // ─── Share modal state ─────────────────────────────────────────────────────
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // ─── Map state ─────────────────────────────────────────────────────────────
  const [mapLoaded, setMapLoaded] = useState(false);

  // ─── Itinerary animation ref ───────────────────────────────────────────────
  const itineraryRef = useRef<HTMLDivElement>(null);

  // ─── Touch swipe for review lightbox ───────────────────────────────────────
  const reviewSwipe = useTouchSwipe(
    () => setReviewLightboxIdx((i) => (i + 1) % (reviewLightboxImages.length || 1)),
    () =>
      setReviewLightboxIdx(
        (i) => (i - 1 + (reviewLightboxImages.length || 1)) % (reviewLightboxImages.length || 1)
      )
  );

  // ─── Body scroll lock ─────────────────────────────────────────────────────
  useEffect(() => {
    const anyOpen =
      reviewLightboxOpen ||
      shareModalOpen ||
      booking.guestsOpen ||
      booking.dateOpen ||
      booking.langOpen;
    if (anyOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [reviewLightboxOpen, shareModalOpen, booking.guestsOpen, booking.dateOpen, booking.langOpen]);

  // ─── Header offset measurement ────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;

    const measureHeaderOffset = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          'header, nav, [data-sticky-header], [class*="header" i], [class*="navbar" i]'
        )
      );
      let maxBottom = 0;
      for (const el of candidates) {
        const cs = window.getComputedStyle(el);
        const isTopAnchored =
          (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
        if (!isTopAnchored) continue;
        const r = el.getBoundingClientRect();
        if (r.height <= 0) continue;
        maxBottom = Math.max(maxBottom, r.bottom);
      }
      if (!maxBottom) {
        const probe = document.elementFromPoint(
          Math.floor(window.innerWidth / 2),
          1
        ) as HTMLElement | null;
        let cur: HTMLElement | null = probe;
        while (cur && cur !== document.body) {
          const cs = window.getComputedStyle(cur);
          const isTopAnchored =
            (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
          if (isTopAnchored) {
            const r = cur.getBoundingClientRect();
            if (r.height > 0) {
              maxBottom = Math.max(maxBottom, r.bottom);
              break;
            }
          }
          cur = cur.parentElement;
        }
      }
      const desktopOffset = Math.max(72, Math.min(180, Math.ceil(maxBottom) + 8));
      const mobileOffset = Math.max(64, Math.min(140, Math.ceil(maxBottom) + 6));
      root.style.setProperty('--header-offset', `${desktopOffset}px`);
      root.style.setProperty('--header-offset-mobile', `${mobileOffset}px`);
    };

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measureHeaderOffset();
      });
    };

    measureHeaderOffset();
    const timeoutId = window.setTimeout(scheduleMeasure, 450);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    return () => {
      window.clearTimeout(timeoutId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
    };
  }, []);

  // ─── Escape for overlays ──────────────────────────────────────────────────
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShareModalOpen(false);
      setReviewLightboxOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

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
  const normalizedStops = useMemo(() => normalizeItinerary(vm?._raw?.itinerary), [vm]);
  const normalizedMeetingPts = useMemo(
    () => normalizeMeetingPoints(vm?._raw?.meetingInfo?.meetingPoints),
    [vm]
  );

  // ─── Booking handler ─────────────────────────────────────────────────────
  const handleBooking = useCallback(async (): Promise<boolean> => {
    if (!vm) return false;

    if (booking.timeSlots.length > 0 && !booking.selectedTime) {
      toast(uiText('select_time_first', 'Please select a time slot first.'), 'warning');
      return false;
    }
    if (booking.availableLanguages.length > 0 && !booking.selectedLang) {
      toast(uiText('select_language_first', 'Please select a language first.'), 'warning');
      return false;
    }
    const missingRequired = vm.bookingQuestions.filter(
      (q) => q.required && !(booking.bookingAnswers[q.question] || '').trim()
    );
    if (missingRequired.length > 0) {
      toast(
        uiText('complete_required_info', 'Please complete the required booking information.'),
        'warning'
      );
      return false;
    }

    const raw = vm._raw;
    const success = await addToCart({
      tourId: vm.identity.id,
      title: vm.identity.title,
      image: vm.media.hero || '',
      price: raw?.price || vm.pricing.fromPrice,
      date: booking.bookDate,
      adultCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.adult,
      childCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.child,
      infantCount: vm.pricing.pricingType === 'PER_HOUR' ? 0 : booking.counts.infant,
      hours: vm.pricing.pricingType === 'PER_HOUR' ? booking.counts.hours : 0,
      pricingType: vm.pricing.pricingType || 'PER_PERSON',
      total: booking.totalPrice,
      time: booking.selectedTime || undefined,
      language: booking.selectedLang || undefined,
      option: booking.activeOption
        ? {
            id: booking.activeOption.id || undefined,
            label: booking.activeOption.title || String(booking.selectedOptionIdx + 1),
          }
        : undefined,
      addons: booking.selectedAddons,
      bookingAnswers: booking.bookingAnswers,
    });
    if (success) toast(uiText('added_to_cart', 'Added to cart!'), 'success');
    return success;
  }, [vm, booking, addToCart, uiText]);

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
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <div className="border-marine/20 border-t-marine h-12 w-12 animate-spin rounded-full border-4" />
        <p className="text-muted-foreground">{uiText('loading', 'Loading experience...')}</p>
      </div>
    );
  }

  if (!vm) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <div className="bg-muted text-muted-foreground flex h-16 w-16 items-center justify-center rounded-full">
          <SearchX size={30} />
        </div>
        <h2 className="text-foreground text-2xl font-bold">Tour Not Found</h2>
        <p className="text-muted-foreground max-w-md">
          The tour you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link
          href="/tours"
          className="bg-marine hover:bg-marine/90 rounded-xl px-6 py-3 font-bold text-white transition-colors"
        >
          Browse All Tours
        </Link>
      </div>
    );
  }

  // Section presence
  const sp = getSectionPresence(vm);

  // Backward-compat data for old section components
  const raw = vm._raw;
  const tourOptions: any[] = raw.options || raw.tourOptions || [];
  const wishlisted = isInWishlist(vm.identity.id);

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

  // Important info groups
  const importantGroups = [
    { title: uiText('what_to_bring', 'What to bring'), items: vm.content.important.whatToBring },
    { title: uiText('not_allowed', 'Not allowed'), items: vm.content.important.notAllowed },
    {
      title: uiText('not_suitable_for', 'Not suitable for'),
      items: vm.content.important.notSuitableFor,
    },
    {
      title: uiText('know_before_you_go', 'Know before you go'),
      items: vm.content.important.knowBeforeYouGo,
    },
  ].filter((group) => group.items.length > 0);

  // Review stats
  const avgRating =
    rawReviews.length > 0
      ? (
          rawReviews.reduce((s: number, r: any) => s + (r.overallRating || 0), 0) /
          rawReviews.length
        ).toFixed(1)
      : vm.trust.rating;

  return (
    <GoogleMapsProvider>
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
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
          onVideoClick={() => {
            /* handled by gallery's VideoModal */
          }}
          uiText={uiText}
        />

        {/* ─── Hero Media Gallery ─── */}
        <TourMediaGallery media={vm.media} title={vm.identity.title} uiText={uiText} />

        {/* ─── Two-column Layout ─── */}
        <TourPdpLayout
          sidebar={
            <TourBookingSidebar
              vm={vm}
              booking={booking}
              formatPrice={formatPrice}
              onAddToCart={async () => {
                return await handleBooking();
              }}
              onBookNow={async () => {
                const success = await handleBooking();
                if (success) router.push('/checkout');
              }}
              uiText={uiText}
            />
          }
        >
          {/* ─── Tour Options ─── */}
          {sp.options && (
            <TourOptionsSection
              options={tourOptions}
              selectedDate={booking.bookDate}
              selectedTime={booking.selectedTime || ''}
              formatPrice={formatPrice}
              onSelectOption={(id) => {
                const idx = tourOptions.findIndex((o: any) => o.id === id);
                if (idx !== -1) {
                  booking.setSelectedOptionIdx(idx);
                  booking.setSelectedTime(null);
                  booking.setSelectedLang(null);
                }
              }}
              onContinue={(id) => {
                const idx = tourOptions.findIndex((o: any) => o.id === id);
                if (idx !== -1) {
                  booking.setSelectedOptionIdx(idx);
                  booking.setSelectedTime(null);
                  booking.setSelectedLang(null);
                }
                document
                  .querySelector('[data-booking-card]')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )}

          {/* ─── Trust Meta + Quick Facts ─── */}
          <TourQuickFactsCard aboutActivityItems={vm.content.aboutActivityItems} />

          {/* ─── Activity Overview ─── */}
          <ActivityOverviewSection
            duration={vm.summary.durationLabel || ''}
            languages={booking.availableLanguages}
            isPrivate={vm.pricing.pricingType === 'PER_GROUP'}
            instantConfirmation={
              vm.summary.confirmationLabel?.toLowerCase().includes('instant') ?? false
            }
          />

          {/* ─── Experience (Highlights + Description + Inclusions) ─── */}
          <ExperienceSection
            highlights={vm.content.highlights}
            fullDesc={vm.content.descriptionHtml || ''}
            inclusions={vm.content.inclusions}
            exclusions={vm.content.exclusions}
            t={t}
          />

          {/* ─── Itinerary ─── */}
          {sp.itinerary && (
            <ItinerarySection
              steps={itineraryItems}
              mapNode={
                normalizedStops.length > 0 ? (
                  <ItineraryMap stops={normalizedStops} onLoad={() => setMapLoaded(true)} />
                ) : null
              }
              itineraryRef={itineraryRef}
              mapLoaded={normalizedStops.length > 0}
              t={t}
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
                    className="border-border hover:bg-muted/30 flex items-center gap-3 rounded-xl border p-3 transition-colors"
                  >
                    <Image
                      src={pt.image || pt.mainImage}
                      alt={pt.title}
                      className="h-[60px] w-[60px] shrink-0 rounded-lg object-cover"
                      width={60}
                      height={60}
                      style={{ objectFit: 'cover' }}
                      unoptimized
                    />
                    <div>
                      <div className="text-foreground font-semibold">{pt.title}</div>
                      <span className="text-muted-foreground flex items-center gap-1 text-sm">
                        <Clock size={14} /> {pt.duration} &bull;{' '}
                        <span style={{ textDecoration: 'line-through' }}>
                          {formatPrice(pt.price || pt.basePrice)}
                        </span>
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* ─── Important Information ─── */}
          {sp.important && (
            <section className="border-border mb-10 border-b pb-10">
              <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                <Info size={22} /> {uiText('important_info', 'Important information')}
              </h3>
              <div className="flex flex-col gap-5">
                {importantGroups.map((group) => (
                  <div key={group.title} className="bg-muted/30 rounded-xl p-4">
                    <div className="text-foreground mb-2 font-semibold">{group.title}</div>
                    <ul className="flex flex-col gap-2">
                      {group.items.map((info: string, idx: number) => (
                        <li
                          key={`${group.title}-${idx}`}
                          className="flex items-start gap-2 text-sm"
                        >
                          <div className="bg-marine/10 text-marine flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                            {idx + 1}
                          </div>
                          <span>{humanizeLabel(info)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ─── Meeting Point ─── */}
          {sp.meeting && raw.meetingInfo && (
            <section className="border-border mb-10 border-b pb-10">
              <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                <MapPin size={22} /> {uiText('meeting_pickup', 'Meeting & pickup')}
              </h3>
              <div className="border-border bg-muted/30 rounded-2xl border p-5">
                {raw.meetingInfo.meetingType && (
                  <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
                    <MapPin size={14} /> {humanizeLabel(raw.meetingInfo.meetingType)}
                  </div>
                )}
                {raw.meetingInfo.pickupDetails && (
                  <p className="text-muted-foreground text-sm">{raw.meetingInfo.pickupDetails}</p>
                )}
                {raw.meetingInfo.meetingPoints?.length > 0 && (
                  <div>
                    {raw.meetingInfo.meetingPoints.map((mp: any, i: number) => (
                      <div key={i} className="mt-3">
                        <div className="text-foreground font-semibold">{mp.address}</div>
                        {mp.instructions && (
                          <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                        )}
                      </div>
                    ))}
                    {raw.meetingInfo.meetingPoints.some((mp: any) => mp.lat && mp.lng) && (
                      <div className="mt-4 h-[280px] overflow-hidden rounded-xl">
                        <MeetingPointMap points={normalizedMeetingPts} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ─── Guide Options ─── */}
          {sp.guideOptions && (
            <section className="border-border mb-10 border-b pb-10">
              <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                <Check size={22} /> {uiText('guide_options', 'Guide options')}
              </h3>
              <div className="border-border rounded-2xl border p-5">
                {vm.guideInfo.inPersonType === 'OFFICIAL' && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700">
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
              </div>
            </section>
          )}

          {/* ─── Audio Guide ─── */}
          {sp.audioGuide && (
            <section className="border-border mb-10 border-b pb-10">
              <div className="bg-muted/30 rounded-2xl p-5">
                <div className="text-foreground mb-2 flex items-center gap-2 text-lg font-bold">
                  <Headphones size={22} /> {uiText('audio_guide', 'Audio guide')}
                </div>
                {vm.audioGuide.description && (
                  <p className="text-muted-foreground text-sm">{vm.audioGuide.description}</p>
                )}
                {vm.audioGuide.languages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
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
            </section>
          )}

          {/* ─── FAQs & Policies ─── */}
          {sp.faqs && (
            <section className="border-border mb-10 border-b pb-10">
              <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
                <Info size={22} /> {uiText('faqs_policies', 'FAQs & policies')}
              </h3>
              <div className="flex flex-col gap-4">
                {vm.policyFaqs.map((item) => (
                  <div key={item.q} className="bg-muted/30 rounded-xl p-4">
                    <div className="text-foreground mb-1 font-semibold">{item.q}</div>
                    <p style={{ color: 'var(--text-body)', lineHeight: 1.6, margin: 0 }}>
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </TourPdpLayout>

        {/* ─── Reviews Section (full-width) ─── */}
        <section className="mx-auto max-w-[1280px] border-t border-slate-100 px-8 py-20">
          <h2 className="mb-10 text-2xl font-black text-slate-900">
            {uiText('reviews_title', 'Customer reviews')} ({rawReviews.length})
          </h2>
          {rawReviews.length > 0 ? (
            <>
              <CustomerPhotosSection
                reviews={rawReviews}
                onOpen={(imgs, idx) => {
                  setReviewLightboxImages(imgs);
                  setReviewLightboxIdx(idx);
                  setReviewLightboxOpen(true);
                }}
              />
              <ReviewsSummary
                avgRating={avgRating}
                count={rawReviews.length}
                reviews={rawReviews}
                t={t}
              />
              <div>
                {rawReviews.map((rev: any, idx: number) => (
                  <ReviewCard
                    key={rev.id || idx}
                    review={rev}
                    index={idx}
                    isAdmin={isAdmin}
                    onOpenImages={(imgs, i) => {
                      setReviewLightboxImages(imgs);
                      setReviewLightboxIdx(i);
                      setReviewLightboxOpen(true);
                    }}
                    onReplyPosted={refreshRawReviews}
                    t={t}
                  />
                ))}
              </div>
              {vm.trust.reviewCount > rawReviews.length && (
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    className="cursor-pointer rounded-full border-[1.5px] border-slate-200 bg-white px-8 py-3 text-[0.9375rem] font-bold transition-colors hover:border-slate-400"
                    onClick={refreshRawReviews}
                  >
                    Show all {vm.trust.reviewCount} reviews
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground text-center text-sm">
              {uiText('no_reviews_yet', 'No reviews yet — be the first to share your experience!')}
            </p>
          )}
          {user && (
            <ReviewComposer
              tourId={vm.identity.id}
              user={user}
              onSubmitted={refreshRawReviews}
              t={t}
            />
          )}
        </section>

        {/* ─── Similar Experiences ─── */}
        <SimilarToursSection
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
          open={reviewLightboxOpen}
          images={reviewLightboxImages}
          currentIdx={reviewLightboxIdx}
          onClose={() => setReviewLightboxOpen(false)}
          onSetIdx={setReviewLightboxIdx}
          swipeHandlers={reviewSwipe}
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
        <a
          href="https://wa.me/905551234567"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-2xl transition-transform hover:scale-110 md:bottom-6"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>
      </div>
    </GoogleMapsProvider>
  );
}
