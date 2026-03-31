'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { toursApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Clock, Languages, Check, Ticket, MapPin, Users, SearchX } from 'lucide-react';
import '@/styles/pdp.css';

// Hooks
import { useTourDetailData } from './hooks/useTourDetailData';
import { useBookingState } from './hooks/useBookingState';
import { useGalleryLightbox } from './hooks/useGalleryLightbox';
import { useReviewLightbox } from './hooks/useReviewLightbox';
import { useHeaderOffset } from './hooks/useHeaderOffset';
import { useItineraryMap, useMeetingMap } from './hooks/useMaps';

// Components
import { ExperienceBreadcrumbs } from './components/ExperienceBreadcrumbs';
import { ExperienceHeadline } from './components/ExperienceHeadline';
import { ExperienceGallery } from './components/ExperienceGallery';
import { ExperienceTrustRow, QuickFactsChips } from './components/ExperienceTrustRow';
import {
  InclusionsExclusionsSection,
  HighlightsSection,
  FullDescriptionSection,
  ImportantInformationSection,
  ItinerarySection,
  MeetingPointSection,
  GuestPhotosSection,
  AudioGuideSection,
  PolicyFaqSection,
} from './components/ContentSections';
import { SimilarToursSection } from './components/SimilarToursSection';
import { ReviewsSummary, ReviewCard, ReviewComposer } from './components/ReviewComponents';
import { BookingSidebarCard, BookingMobileStickyBar, TrustSignalCluster } from './components/BookingComponents';
import { GalleryLightbox, ReviewLightbox, ShareModal, VideoModal } from './components/OverlayComponents';

/* eslint-disable @typescript-eslint/no-explicit-any */

export default function TourDetailClientShell() {
  const params    = useParams();
  const router    = useRouter();
  const pathname  = usePathname();
  const { t }     = useI18n();
  const { formatPrice }                             = useCurrency();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { user, isAdmin }                           = useAuth();

  const paramId = params.id as string;

  // ─── Data ─────────────────────────────────────────────────────────────────────
  const { tour, loading, allTours } = useTourDetailData(paramId);

  // ─── Booking state ──────────────────────────────────────────────────────────
  const booking = useBookingState(tour);

  // ─── Gallery / overlay state ────────────────────────────────────────────────
  const gallery  = useGalleryLightbox(tour);
  const reviewLB = useReviewLightbox();

  // ─── Header offset effect (CSS vars) ────────────────────────────────────────
  useHeaderOffset();

  // ─── Map refs ────────────────────────────────────────────────────────────────
  const mapRef        = useRef<HTMLDivElement>(null);
  const meetingMapRef = useRef<HTMLDivElement>(null);
  const itineraryRef  = useRef<HTMLDivElement>(null);

  useItineraryMap(tour, mapRef);
  useMeetingMap(tour, meetingMapRef);

  // ─── Reviews ─────────────────────────────────────────────────────────────────
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsVisible, setReviewsVisible] = useState(6);
  useEffect(() => { if (tour) setReviews((tour as any).reviews || []); }, [tour]);

  const reloadReviews = useCallback(async () => {
    const res = await toursApi.get(paramId);
    setReviews((res.tour || res).reviews || []);
  }, [paramId]);

  const reviewDimensions = useMemo(() => {
    if (reviews.length === 0) return [];
    const dims = ['Value', 'Guide', 'Service', 'Food', 'Transport'];
    return dims.map(label => {
      const key = label.toLowerCase();
      const vals = reviews.map((r: any) => Number(r[key] || r[`${key}Rating`] || 0)).filter(v => v > 0);
      return { label, value: vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0 };
    }).filter(d => d.value > 0);
  }, [reviews]);

  // ─── Body scroll lock ─────────────────────────────────────────────────────────
  useEffect(() => {
    const locked = gallery.lightboxOpen || gallery.videoModalOpen || gallery.shareModalOpen
      || reviewLB.reviewLightboxOpen || booking.guestsOpen || booking.dateOpen || booking.langOpen;
    document.body.style.overflow = locked ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [
    gallery.lightboxOpen, gallery.videoModalOpen, gallery.shareModalOpen,
    reviewLB.reviewLightboxOpen, booking.guestsOpen, booking.dateOpen, booking.langOpen,
  ]);

  // ─── Global Escape + scroll close ────────────────────────────────────────────
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      booking.setGuestsOpen(false); booking.setDateOpen(false); booking.setLangOpen(false);
      gallery.setShareModalOpen(false); gallery.setVideoModalOpen(false);
      reviewLB.closeReviewLightbox();
    };
    const closePopovers = () => {
      booking.setGuestsOpen(false); booking.setDateOpen(false); booking.setLangOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    window.addEventListener('resize', closePopovers);
    window.addEventListener('scroll', closePopovers, { passive: true });
    return () => {
      window.removeEventListener('keydown', onEsc);
      window.removeEventListener('resize', closePopovers);
      window.removeEventListener('scroll', closePopovers);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Lightbox keyboard nav ────────────────────────────────────────────────────
  useEffect(() => {
    if (!gallery.lightboxOpen) return;
    const n = gallery.items.length || 1;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     { gallery.setLightboxOpen(false); gallery.setLightboxGridView(false as any); }
      if (e.key === 'ArrowLeft')  gallery.setLightboxIdx(i => (i - 1 + n) % n);
      if (e.key === 'ArrowRight') gallery.setLightboxIdx(i => (i + 1) % n);
      if (e.key === 'g' || e.key === 'G') gallery.setLightboxGridView(v => !v);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [gallery.lightboxOpen, gallery.items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Computed from tour ───────────────────────────────────────────────────────
  const tourAddons = useMemo<{ id: string; label: string; price: number; perPerson: boolean }[]>(() => {
    const raw = (tour as any)?.addons;
    if (!Array.isArray(raw)) return [];
    return raw.map((a: any, i: number) => ({
      id:        String(a?.id || a?.label || i),
      label:     String(a?.label || `Addon ${i + 1}`),
      price:     Number(a?.price) || 0,
      perPerson: Boolean(a?.perPerson),
    }));
  }, [tour]);

  const bookingQuestions = useMemo<{ question: string; required: boolean }[]>(() => {
    const raw = (tour as any)?.bookingQuestions;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((q: any) => typeof q === 'string'
        ? { question: q, required: true }
        : { question: String(q?.question || '').trim(), required: Boolean(q?.required) }
      )
      .filter((q: { question: string }) => q.question.length > 0);
  }, [tour]);

  const timeSlots = useMemo<string[]>(() => {
    if (!tour) return [];
    const opts: any[] = (tour as any).options || [];
    const active = opts[booking.selectedOptionId];
    if (active?.timeSlots?.length) return active.timeSlots;
    return (tour as any).schedule?.slots || [];
  }, [tour, booking.selectedOptionId]);

  const availableLanguages = useMemo<string[]>(() => {
    if (!tour) return ['English'];
    const opts: any[] = (tour as any).options || [];
    const active = opts[booking.selectedOptionId];
    if (active?.languages?.length) return active.languages;
    if ((tour as any).guideInfo?.supportedLangs?.length)
      return (tour as any).guideInfo.supportedLangs.map((l: any) => l.language);
    return ['English'];
  }, [tour, booking.selectedOptionId]);

  const guestPhotos = useMemo<string[]>(() => {
    const p: string[] = [];
    reviews.forEach((r: any) => { if (r.images?.length) p.push(...r.images); });
    return p.slice(0, 8);
  }, [reviews]);

  // ─── Handle booking ────────────────────────────────────────────────────────────
  const uiText = useCallback((key: string, fallback: string): string => {
    const raw = t(key);
    return (!raw || raw === key) ? fallback : raw;
  }, [t]);

  const handleBooking = useCallback((): boolean => {
    if (!tour) return false;
    if (timeSlots.length > 0 && !booking.selectedTime) {
      toast(uiText('select_time_first', 'Please select a time slot first.'), 'warning'); return false;
    }
    if (availableLanguages.length > 0 && !booking.selectedLang) {
      toast(uiText('select_language_first', 'Please select a language first.'), 'warning'); return false;
    }
    const missing = bookingQuestions.filter(q => q.required && !(booking.bookingAnswers[q.question] || '').trim());
    if (missing.length > 0) {
      toast(uiText('complete_required_info', 'Please complete the required booking information.'), 'warning'); return false;
    }
    const raw = tour as any;
    const opts: any[] = raw.options || [];
    const activeOption = opts[booking.selectedOptionId] || null;
    addToCart({
      tourId: raw.id, title: raw.title, image: raw.mainImage || raw.image, price: raw.price,
      date: booking.bookDate,
      adults:   raw.pricingType === 'PER_HOUR' ? 0                : booking.counts.adult,
      children: raw.pricingType === 'PER_HOUR' ? 0                : booking.counts.child,
      infants:  raw.pricingType === 'PER_HOUR' ? 0                : booking.counts.infant,
      hours:    raw.pricingType === 'PER_HOUR' ? booking.counts.hours : 0,
      pricingType: raw.pricingType || 'PER_PERSON',
      total:    booking.totalPrice,
      time:     booking.selectedTime    || undefined,
      language: booking.selectedLang    || undefined,
      option:   activeOption?.label     || undefined,
      addons:   booking.selectedAddons,
      bookingAnswers: booking.bookingAnswers,
    });
    toast(uiText('added_to_cart', 'Added to cart!'), 'success');
    return true;
  }, [tour, booking, timeSlots, availableLanguages, bookingQuestions, addToCart, uiText]);

  void router; // satisfied by BookingSidebarCard internally

  // ─── Early exits ─────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="pdp-loading">
      <div className="pdp-loading__spinner" />
      <p style={{ color: 'var(--text-muted)', margin: 0 }}>{uiText('loading', 'Loading experience...')}</p>
    </div>
  );
  if (!tour) return (
    <div className="pdp-not-found">
      <div className="pdp-not-found__icon"><SearchX size={30} /></div>
      <h2 className="pdp-not-found__title">Tour Not Found</h2>
      <p className="pdp-not-found__text">The tour you&apos;re looking for doesn&apos;t exist or has been removed.</p>
      <Link href="/tours" className="sl-btn sl-btn--primary">Browse All Tours</Link>
    </div>
  );

  // ─── Normalize tour ───────────────────────────────────────────────────────────
  const d = tour as any;
  const data = {
    ...d,
    reviews_count: Array.isArray(d.reviews) ? d.reviews.length : (d.reviewCount || 0),
    location:  d.location?.name  || d.location  || '',
    category:  d.category?.name  || d.category  || '',
    duration:  d.durationText    || d.duration   || '',
    shortDesc: d.subtitle        || d.shortDescription || '',
    fullDesc:  d.fullDesc        || d.description || '',
    mainImage: d.mainImage       || d.image,
    inclusions: d.inclusions     || d.includes   || [],
    exclusions: d.exclusions     || d.excludes   || [],
    highlights: d.highlights     || [],
    tourContent: d.tourContent   || {},
    itinerary: d.itinerary?.length > 0 ? d.itinerary : [
      { title: 'Meeting point',   desc: 'Kabatas Iskelesi',              type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the sights of Istanbul',                    duration: '2 hours',        coords: [41.0450, 29.0150] },
      { title: 'Return',          desc: 'Back to original meeting point', type: 'pin-start', duration: 'End of tour',   coords: [41.0337, 28.9921] },
    ],
  };

  const galleryImages: string[] = [data.mainImage, ...(d.gallery || [])].filter(Boolean);
  const wishlisted               = isInWishlist(data.id);
  const avgRating                = reviews.length > 0
    ? (reviews.reduce((s: number, r: any) => s + r.overallRating, 0) / reviews.length).toFixed(1)
    : data.rating;
  const reviewLabel              = data.reviews_count === 1
    ? uiText('review', 'Review')
    : uiText('reviews_label', 'Reviews');

  const aboutActivity = {
    cancellation:  String(data.tourContent?.aboutActivity?.cancellation  || 'Free cancellation'),
    ticketType:    String(data.tourContent?.aboutActivity?.ticketType    || 'Mobile ticket'),
    confirmation:  String(data.tourContent?.aboutActivity?.confirmation  || 'Instant confirmation'),
    pickup: String(data.tourContent?.aboutActivity?.pickup || (
      data.meetingInfo?.meetingType === 'PICKUP_ONLY' || data.meetingInfo?.meetingType === 'MEET_OR_PICKUP'
        ? 'Pickup available' : 'Meet at starting point'
    )),
    accessibility: String(data.tourContent?.aboutActivity?.accessibility || ''),
  };

  const itinerarySteps = (data.itinerary || []).map((item: any, idx: number) => ({
    title:       String(item?.title || `Stop ${idx + 1}`),
    description: String(item?.description || item?.desc || '').trim(),
    duration:    String(item?.duration || 'Flexible'),
    label:       String(item?.type    || 'Stop'),
    coords:      item?.coords || (item?.lat !== undefined ? [item.lat, item.lng] : null),
  }));

  const importantGroups = [
    { title: uiText('what_to_bring',      'What to bring'),      items: (data.tourContent?.important?.whatToBring     || []) as string[] },
    { title: uiText('not_allowed',        'Not allowed'),        items: (data.tourContent?.important?.notAllowed      || []) as string[] },
    { title: uiText('not_suitable_for',   'Not suitable for'),   items: (data.tourContent?.important?.notSuitableFor  || []) as string[] },
    { title: uiText('know_before_you_go', 'Know before you go'), items: (data.tourContent?.important?.knowBeforeYouGo || []) as string[] },
  ].filter(g => g.items.some((i: string) => i?.trim()));

  const policyFaqs = [
    { q: uiText('faq_cancellation_title', 'What is the cancellation policy?'),
      a: aboutActivity.cancellation },
    { q: uiText('faq_confirmation_title', 'How will I receive my confirmation?'),
      a: aboutActivity.confirmation },
    { q: uiText('faq_meeting_title', 'Where do we meet?'),
      a: data.meetingInfo?.pickupDetails || uiText('faq_meeting_default', 'Meeting details are shared after booking.') },
  ];

  const aboutActivityItems = [
    { icon: Clock,     label: uiText('duration',      'Duration'),    value: data.duration },
    { icon: Languages, label: uiText('language',      'Language'),    value: availableLanguages.join(', ') },
    { icon: Check,     label: uiText('cancellation',  'Cancellation'),value: aboutActivity.cancellation },
    { icon: Ticket,    label: uiText('ticket_type',   'Ticket type'), value: aboutActivity.ticketType },
    { icon: Check,     label: uiText('confirmation',  'Confirmation'),value: aboutActivity.confirmation },
    { icon: MapPin,    label: uiText('pickup',        'Pickup'),      value: aboutActivity.pickup },
    { icon: Users,     label: uiText('accessibility', 'Accessibility'),value: aboutActivity.accessibility },
  ].filter(item => item.value && String(item.value).trim().length > 0);

  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : '';

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="pdp">
      <ExperienceBreadcrumbs
        category={data.category}
        title={data.title}
        t={t}
      />

      <ExperienceHeadline
        title={data.title}
        subtitle={data.shortDesc}
        badge={data.badge}
        isGroupPackage={data.isGroupPackage}
        rating={data.rating}
        reviewsCount={data.reviews_count}
        avgRating={avgRating}
        reviewLabel={reviewLabel}
        location={data.location}
        duration={data.duration}
        wishlisted={wishlisted}
        hasVideo={Boolean(data.videoUrl)}
        onWishlist={() => toggleWishlist(data.id)}
        onShare={() => gallery.setShareModalOpen(true)}
        onVideo={() => gallery.setVideoModalOpen(true)}
        t={t}
      />

      <ExperienceGallery
        gallery={galleryImages}
        title={data.title}
        verticalVideo={data.verticalVideo}
        videoUrl={data.videoUrl}
        lightboxItems={gallery.items}
        onOpenLightbox={(idx, grid) => {
          gallery.setLightboxIdx(idx);
          gallery.setLightboxOpen(true);
          if (grid) gallery.setLightboxGridView(true as any);
        }}
        onOpenVideo={() => gallery.setVideoModalOpen(true)}
        t={t}
      />

      <div className="pdp-layout">
        <div className="pdp-main">
          <ExperienceTrustRow items={aboutActivityItems} />
          <QuickFactsChips items={aboutActivityItems} />

          <InclusionsExclusionsSection
            inclusions={data.inclusions}
            exclusions={data.exclusions}
            t={t}
          />

          <HighlightsSection highlights={data.highlights} t={t} />

          <ItinerarySection
            steps={itinerarySteps}
            mapRef={mapRef}
            itineraryRef={itineraryRef}
            t={t}
          />

          <FullDescriptionSection fullDesc={data.fullDesc} t={t} />

          <ImportantInformationSection
            groups={importantGroups}
            flatItems={data.importantInfo || []}
            t={t}
          />

          <MeetingPointSection
            meetingInfo={data.meetingInfo}
            meetingMapRef={meetingMapRef}
            t={t}
          />

          <GuestPhotosSection
            photos={guestPhotos}
            onOpen={(images, idx) => reviewLB.openReviewLightbox(images, idx)}
            t={t}
          />

          <section className="pdp-section">
            <h3 className="pdp-section__title">
              {uiText('reviews_title', 'Guest reviews')} ({reviews.length})
            </h3>
            <ReviewsSummary avgRating={avgRating} count={reviews.length} dimensions={reviewDimensions} t={t} />
            {reviews.slice(0, reviewsVisible).map((rev: any, idx: number) => (
              <ReviewCard
                key={rev.id || idx}
                review={rev}
                index={idx}
                isAdmin={isAdmin}
                onOpenImages={(imgs, i) => reviewLB.openReviewLightbox(imgs, i)}
                onReplyPosted={reloadReviews}
                t={t}
              />
            ))}
            {reviewsVisible < reviews.length && (
              <button className="pdp-reviews__show-more" onClick={() => setReviewsVisible(v => v + 6)}>
                Show more reviews ({reviews.length - reviewsVisible} remaining)
              </button>
            )}
            {user && (
              <ReviewComposer
                tourId={data.id}
                user={user}
                onSubmitted={reloadReviews}
                t={t}
              />
            )}
          </section>

          <PolicyFaqSection faqs={policyFaqs} t={t} />
          <AudioGuideSection audioGuide={data.audioGuide} t={t} />
        </div>

        <aside className="pdp-sidebar">
          <BookingSidebarCard
            tour={data}
            booking={booking}
            timeSlots={timeSlots}
            availableLanguages={availableLanguages}
            tourAddons={tourAddons}
            bookingQuestions={bookingQuestions}
            totalPrice={booking.totalPrice}
            addonsTotal={booking.addonsTotal}
            formatPrice={formatPrice}
            handleBooking={handleBooking}
            t={t}
          />
          <TrustSignalCluster
            cancellation={aboutActivity.cancellation}
            languages={availableLanguages}
          />
        </aside>
      </div>

      <SimilarToursSection
        currentId={data.id}
        currentCategory={data.category}
        currentLocation={data.location}
        allTours={allTours}
        t={t}
      />

      <BookingMobileStickyBar
        totalPrice={booking.totalPrice}
        tour={data}
        formatPrice={formatPrice}
      />

      {/* Overlays */}
      <GalleryLightbox
        items={gallery.items}
        index={gallery.lightboxIdx}
        isOpen={gallery.lightboxOpen}
        gridView={gallery.lightboxGridView}
        onClose={() => { gallery.setLightboxOpen(false); gallery.setLightboxGridView(false as any); }}
        onNav={gallery.setLightboxIdx}
        onToggleGrid={() => gallery.setLightboxGridView(v => !v)}
      />
      <ReviewLightbox
        images={reviewLB.reviewLightboxImages}
        index={reviewLB.reviewLightboxIdx}
        isOpen={reviewLB.reviewLightboxOpen}
        onClose={reviewLB.closeReviewLightbox}
        onNav={reviewLB.setReviewLightboxIdx}
      />
      <ShareModal
        isOpen={gallery.shareModalOpen}
        onClose={() => gallery.setShareModalOpen(false)}
        tourTitle={data.title}
        currentUrl={currentUrl}
        t={t}
      />
      <VideoModal
        isOpen={gallery.videoModalOpen}
        onClose={() => gallery.setVideoModalOpen(false)}
        videoUrl={data.videoUrl || ''}
      />

      {/* WhatsApp floating button */}
      <a href="https://wa.me/905551234567" target="_blank" rel="noopener noreferrer"
        className="pdp-whatsapp" aria-label="Contact via WhatsApp">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="white" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </a>
    </div>
  );
}
