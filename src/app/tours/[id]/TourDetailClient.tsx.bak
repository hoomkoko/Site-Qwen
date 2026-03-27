'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { toursApi, reviewsApi } from '@/lib/api-client';
import { sanitizeHtml } from '@/lib/security';
import { toast } from '@/components/Toast';
import '@/styles/details.css';
import {
  Heart, Star, Clock, MapPin, Users, Languages, ChevronLeft, ChevronRight,
  Check, X, Play, Minus, Plus, Ship, Anchor, CircleDot, Octagon, MessageSquare,
  Search, SearchX, ArrowRight, Share2, Facebook, Twitter, Mail, MessageCircle, Link as LinkIcon, Copy
} from 'lucide-react';

export default function TourDetailClient() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useCart();
  const { user, isAdmin } = useAuth();

  const paramId = params.id as string;
  const [tour, setTour] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    toursApi.get(paramId).then(res => {
      setTour(res.tour || res);
    }).catch(() => {
      setTour(null);
    }).finally(() => setLoading(false));
  }, [paramId]);

  // === ALL UI HOOKS — must be before any conditional return (React Rules of Hooks) ===

  /* Booking Form */
  const [counts, setCounts] = useState({ adult: 2, child: 0, infant: 0, hours: 1 });
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split('T')[0]);

  /* Lightbox & Video & Share */
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [reviewLightboxOpen, setReviewLightboxOpen] = useState(false);
  const [reviewLightboxImages, setReviewLightboxImages] = useState<string[]>([]);
  const [reviewLightboxIdx, setReviewLightboxIdx] = useState(0);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const pathname = usePathname();

  /* Reviews */
  const [reviews, setReviews] = useState<any[]>([]);
  useEffect(() => { if (tour) setReviews((tour as any).reviews || []); }, [tour]);
  const [reviewForm, setReviewForm] = useState<{rating: number; text: string; images: string[]}>({ rating: 5, text: '', images: [] });
  const [inlineReplyId, setInlineReplyId] = useState<string | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');

  /* Maps */
  const mapRef = useRef<HTMLDivElement>(null);
  const meetingMapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined' || !tour) return;
    let mapInstance: any = null;
    let meetingMapInstance: any = null;
    const itinerary: any[] = (tour as any).itinerary?.length > 0 ? (tour as any).itinerary : [
      { title: 'Meeting point', desc: 'Kabataş İskelesi', icon: 'map-pin', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', icon: 'ship', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', icon: 'anchor', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ];
    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      // @ts-expect-error -- CSS import for leaflet styles
      await import('leaflet/dist/leaflet.css');
      if (!mapRef.current) return;
      const points = itinerary.filter((i: any) => i.coords).map((i: any) => i.coords);
      if (points.length === 0) return;
      mapInstance = L.map(mapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);
      const bounds = L.latLngBounds(points);
      const usedCoords: Record<string, number> = {};
      itinerary.forEach((item: any, idx: number) => {
        if (!item.coords) return;
        let lat = item.coords[0], lng = item.coords[1];
        const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
        if (usedCoords[key]) { lat += 0.00015 * usedCoords[key]; lng += 0.00015 * usedCoords[key]; usedCoords[key]++; } else { usedCoords[key] = 1; }
        const isStart = item.type === 'pin-start' || idx === 0;
        const color = isStart ? '#ff5a5f' : '#c56161';
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:${color}; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;">${idx + 1}</div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([lat, lng], { icon }).addTo(mapInstance).bindPopup(`<strong>${idx + 1}. ${item.title || 'Stop'}</strong><br><span style="color:#666">${item.desc || ''}</span>`);
      });
      L.polyline(points, { color: '#c56161', weight: 10, opacity: 0.1, lineCap: 'round' }).addTo(mapInstance);
      L.polyline(points, { color: '#c56161', weight: 4, opacity: 0.8, lineCap: 'round', lineJoin: 'round' }).addTo(mapInstance);
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
    };
    const loadMeetingMap = async () => {
      const L = (await import('leaflet')).default;
      if (!meetingMapRef.current) return;
      const meetingPoints = (tour as any).meetingInfo?.meetingPoints || [];
      if (meetingPoints.length === 0) return;
      const mPoints = meetingPoints.filter((mp: any) => mp.lat && mp.lng);
      if (mPoints.length === 0) return;
      if (meetingMapInstance) return;
      meetingMapInstance = L.map(meetingMapRef.current as HTMLElement, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(meetingMapInstance);
      const mBounds = L.latLngBounds(mPoints.map((mp: any) => [mp.lat, mp.lng]));
      mPoints.forEach((mp: any, idx: number) => {
        void idx;
        const icon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background:#0f766e; width:32px; height:32px; border-radius:50%; border:3px solid white; box-shadow:0 10px 20px rgba(0,0,0,0.15); display:flex; align-items:center; justify-content:center; color:white; font-weight:700; font-size:13px;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          iconSize: [32, 32], iconAnchor: [16, 16],
        });
        L.marker([mp.lat, mp.lng], { icon }).addTo(meetingMapInstance).bindPopup(`<strong>${mp.address || 'Meeting Point'}</strong>`);
      });
      meetingMapInstance.fitBounds(mBounds, { padding: [50, 50], maxZoom: 15 });
    };
    loadMap();
    loadMeetingMap();
    return () => { 
      if (mapInstance) { mapInstance.remove(); mapInstance = null; } 
      if (meetingMapInstance) { meetingMapInstance.remove(); meetingMapInstance = null; }
    };
  }, [tour]);
  // === END OF HOOKS ===

  if (loading) return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <div style={{ width: 48, height: 48, border: '3px solid #fee2e2', borderTopColor: '#309cc7', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!tour) return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Tour Not Found</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>The tour you&apos;re looking for doesn&apos;t exist or has been removed.</p>
      <Link href="/tours" className="btn btn-primary">Browse All Tours</Link>
    </div>
  );

  const data = {
    ...tour,
    reviews_count: Array.isArray(tour.reviews) ? tour.reviews.length : (tour.reviewCount || 0),
    location: tour.location?.name || '',
    category: tour.category?.name || '',
    duration: tour.durationText || tour.duration || '',
    mainImage: tour.mainImage || tour.image,
    sideImages: tour.sideImages || [tour.image, tour.image],
    highlights: tour.highlights || ['Premium Experience', 'Expert Local Guide', 'Bosphorus Views'],
    itinerary: tour.itinerary?.length > 0 ? tour.itinerary : [
      { title: 'Meeting point', desc: 'Kabataş İskelesi', icon: 'map-pin', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Tour Experience', desc: 'Enjoy the beautiful sights of Istanbul', icon: 'ship', duration: '2 hours', coords: [41.0450, 29.0150] },
      { title: 'Return', desc: 'Back to original meeting point', icon: 'anchor', type: 'pin-start', duration: 'End of tour', coords: [41.0337, 28.9921] },
    ],
  };

  const gallery = [data.mainImage, ...(data.gallery || [])].filter(Boolean);
  const wishlisted = isInWishlist(data.id);

  let originalPrice = 0;
  const packageToursList: any[] = [];
  // Package pricing would require additional API call; skip for now
  // if (data.isGroupPackage && data.packageTourIds?.length) { ... }

  /* Booking Form */
  const today = new Date().toISOString().split('T')[0];

  const updateCount = (type: string, inc: boolean) => {
    setCounts(prev => {
      const val = (prev as any)[type];
      if (inc) return { ...prev, [type]: val + 1 };
      if (type === 'adult' && val <= 1) return prev;
      if (type === 'hours' && val <= 1) return prev;
      if (val <= 0) return prev;
      return { ...prev, [type]: val - 1 };
    });
  };

  let totalPrice = 0;
  if (data.pricingType === 'PER_HOUR') {
    const baseP = data.basePrice || 0;
    const baseDiscountPct = data.basePriceDiscount || 0;
    totalPrice = counts.hours * Math.max(0, baseP * (1 - baseDiscountPct / 100));
  } else {
    const adP = data.adultPrice || data.price || 0;
    const adDiscountPct = data.adultDiscount || 0;
    const chP = data.childPrice || 0;
    const chDiscountPct = data.childDiscount || 0;
    const inP = data.infantPrice || 0;
    const inDiscountPct = data.infantDiscount || 0;
    totalPrice = (counts.adult * Math.max(0, adP * (1 - adDiscountPct / 100))) +
      (counts.child * Math.max(0, chP * (1 - chDiscountPct / 100))) +
      (counts.infant * Math.max(0, inP * (1 - inDiscountPct / 100)));
  }

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    addToCart({
      tourId: data.id,
      title: data.title,
      image: data.mainImage,
      price: data.price,
      date: bookDate,
      adults: data.pricingType === 'PER_HOUR' ? 0 : counts.adult,
      children: data.pricingType === 'PER_HOUR' ? 0 : counts.child,
      infants: data.pricingType === 'PER_HOUR' ? 0 : counts.infant,
      hours: data.pricingType === 'PER_HOUR' ? counts.hours : 0,
      pricingType: data.pricingType || 'PER_PERSON',
      total: totalPrice,
    });
    toast(t('added_to_cart') || 'Added to cart!', 'success');
  };

  /* Lightbox & Video & Share */
  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(data?.title || '')}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent((data?.title || '') + ' ' + currentUrl)}`,
    email: `mailto:?subject=${encodeURIComponent(data?.title || '')}&body=${encodeURIComponent(currentUrl)}`
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
      // Handle standard youtube.com/watch?v=ID
      if (url.includes('youtube.com/watch?v=')) {
        const videoId = new URL(url).searchParams.get('v');
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      }
      // Handle youtu.be/ID
      if (url.includes('youtu.be/')) {
        const videoId = url.split('youtu.be/')[1].split('?')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      }
      // Handle youtube.com/shorts/ID
      if (url.includes('youtube.com/shorts/')) {
        const videoId = url.split('youtube.com/shorts/')[1].split('?')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      }
    } catch (e) {
      console.error("Error parsing video URL", e);
    }
    return url;
  };

  /* Reviews */

  const submitInlineReply = async (reviewId: string) => {
    if (!inlineReplyText.trim()) return;
    try {
      await reviewsApi.update(reviewId, { adminReply: inlineReplyText });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const t = res.tour || res;
      setReviews(t.reviews || []);
      setInlineReplyId(null);
      setInlineReplyText('');
      toast('Reply posted successfully!', 'success');
    } catch { toast('Failed to post reply', 'error'); }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (reviewForm.images.length + files.length > 3) {
      toast(t('max_3_images') || 'Maximum 3 images allowed', 'warning');
      return;
    }

    let processedCount = 0;
    const newImages: string[] = [];

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const MAX_SIZE = 800;

            if (width > height && width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            } else if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            newImages.push(canvas.toDataURL('image/jpeg', 0.6));
            processedCount++;

            if (processedCount === files.length) {
              setReviewForm(prev => ({ ...prev, images: [...prev.images, ...newImages] }));
            }
          };
          img.src = ev.target.result as string;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast(t('login_required') || 'Please login first', 'warning'); return; }
    try {
      await reviewsApi.create({
        tourId: data.id,
        rating: reviewForm.rating,
        comment: reviewForm.text,
      });
      // Reload reviews
      const res = await toursApi.get(paramId);
      const tourData = res.tour || res;
      setReviews(tourData.reviews || []);
      setReviewForm({ rating: 5, text: '', images: [] });
      toast(t('review_submitted') || 'Review submitted successfully!', 'success');
    } catch (err: any) {
      console.error("Review submission error: ", err);
      toast(t('review_error') || 'Error submitting review.', 'error');
    }
  };

  const reviewLabel = data.reviews_count === 1 ? t('review') : t('reviews_label');
  const avgRating = reviews.length > 0 ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1) : data.rating;

  return (
    <>
      {/* Breadcrumb */}
      <div className="container" style={{ paddingTop: '7rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.9rem', color: '#999', marginBottom: '1rem' }}>
          <Link href="/" style={{ color: '#999', textDecoration: 'none' }}>{t('home') || 'Home'}</Link>
          <span>/</span>
          <Link href="/tours" style={{ color: '#999', textDecoration: 'none' }}>{t('all_tours') || 'Tours'}</Link>
          <span>/</span>
          <span style={{ color: 'var(--secondary)', fontWeight: 600 }}>{data.title}</span>
        </div>
      </div>

      {/* Header */}
      <div className="container" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
              <h1 style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: '2.5rem', color: 'var(--secondary)' }}>{data.title}</h1>
              {data.isGroupPackage && (
                <span style={{ background: '#ff3b30', color: 'white', padding: '4px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 }}>🌟 Combo Deal</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', color: '#666' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Star size={16} style={{ fill: '#ffb800', color: '#ffb800' }} /> {data.rating} ({data.reviews_count} {reviewLabel})</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={16} /> {data.duration}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={16} /> {data.location}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            {data.videoUrl && (
              <button className="btn-video" onClick={() => setVideoModalOpen(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 50, padding: '0.8rem 1.5rem', background: 'var(--secondary)', border: 'none', cursor: 'pointer', color: 'white', textDecoration: 'none', fontWeight: 600, boxShadow: '0 4px 15px rgba(0,0,0,0.1)', transition: 'transform 0.2s' }}>
                <Play size={20} fill="currentColor" /> {t('watch_video') || 'Watch Video'}
              </button>
            )}
            <button className={`wishlist-btn-large${wishlisted ? ' active' : ''}`} onClick={() => toggleWishlist(data.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 50, padding: '0.8rem 1.5rem', background: 'white', border: '1px solid #ddd', fontWeight: 600, cursor: 'pointer', color: 'var(--secondary)', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
              <Heart size={20} style={wishlisted ? { fill: '#ff5a5f', color: '#ff5a5f' } : {}} /> {t('save') || 'Save'}
            </button>
            <button onClick={() => setShareModalOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 50, padding: '0.8rem 1.5rem', background: 'white', border: '1px solid #ddd', fontWeight: 600, cursor: 'pointer', color: 'var(--secondary)', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
              <Share2 size={20} /> {t('share') || 'Share'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '3rem', alignItems: 'start', paddingBottom: '6rem' }}>
        {/* Left */}
        <div>
          {/* Gallery */}
          <div style={{ marginBottom: '1rem', position: 'relative' }}>
            {data.verticalVideo ? (
              // PREMIUM VIEW: Vertical Video on the Left, Photos on the Right
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', borderRadius: 24, overflow: 'hidden', height: 480 }}>
                {/* Left: Video */}
                <div style={{ width: '100%', height: '100%', background: '#000' }}>
                  <iframe 
                    src={getEmbedUrl(data.verticalVideo)} 
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen 
                  />
                </div>
                {/* Right: Photos */}
                {gallery.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
                    <img src={gallery[0]} alt={data.title} style={{ flex: 1, width: '100%', objectFit: 'cover', minHeight: 0, cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }} />
                    {gallery.length > 1 && (
                      <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minHeight: 0 }}>
                        <img src={gallery[1]} alt="Gallery" style={{ flex: 1, width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(1); }} />
                        {gallery[2] && (
                          <img src={gallery[2]} alt="Gallery" style={{ flex: 1, width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(2); }} />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              // STANDARD VIEW: Photos only
              <div style={{ display: 'grid', gridTemplateColumns: gallery.length > 1 ? '2fr 1fr' : '1fr', gap: '0.5rem', borderRadius: 24, overflow: 'hidden', height: gallery.length > 1 ? 480 : 400 }}>
                <img src={gallery[0]} alt={data.title} style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }} />
                {gallery.length > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
                    {gallery[1] && <img src={gallery[1]} alt="Gallery" style={{ flex: 1, width: '100%', objectFit: 'cover', minHeight: 0, cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(1); }} />}
                    {gallery[2] && (
                      <div style={{ flex: 1, minHeight: 0 }}>
                        <img src={gallery[2]} alt="Gallery" style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} onClick={() => { setLightboxOpen(true); setLightboxIdx(2); }} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* View All Photos Button */}
            <button 
              onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}
              style={{
                position: 'absolute', right: 20, bottom: 20,
                background: 'white', color: 'var(--secondary)',
                border: 'none', padding: '0.6rem 1.2rem',
                borderRadius: 8, fontWeight: 600, fontSize: '0.9rem',
                display: 'flex', alignItems: 'center', gap: 6,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)', cursor: 'pointer',
                transition: 'transform 0.2s', zIndex: 10
              }}
              onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
              onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <CircleDot size={16} /> {t('view_all_photos') || 'View All Photos'}
            </button>
          </div>

          {/* Package Inclusions */}
          {data.isGroupPackage && packageToursList.length > 0 && (
            <div style={{ marginBottom: '3rem', padding: '2rem', background: '#f8fafc', borderRadius: 24, border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>{t('tours_included_in_package') || 'Tours Included in This Combo'}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {packageToursList.map(pt => (
                  <Link href={`/tours/${pt.slug || pt.id}`} key={pt.id} style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'white', borderRadius: 16, textDecoration: 'none', color: 'inherit', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                    <img src={pt.image || pt.mainImage} alt={pt.title} style={{ width: 80, height: 80, borderRadius: 12, objectFit: 'cover' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <strong style={{ fontSize: '1.1rem', marginBottom: '4px' }}>{pt.title}</strong>
                      <span style={{ color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={14} /> {pt.duration} • <span style={{ textDecoration: 'line-through' }}>{formatPrice(pt.price || pt.basePrice)}</span>
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Guide Options */}
          {data.guideInfo?.hasGuides && data.guideInfo.supportedLangs?.length > 0 && (
            <div style={{ marginBottom: '3rem', padding: '1.5rem', background: '#f8fafc', borderRadius: 20, border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.2rem', color: '#1e293b' }}>
                <Check size={24} style={{ verticalAlign: 'middle', marginRight: 8, color: 'var(--primary)' }} />
                {t('guide_options') || 'Guide Options'}
              </h3>

              {data.guideInfo.inPersonType === 'OFFICIAL' && (
                <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e', fontWeight: 600 }}>
                  <Check size={18} /> {t('official_guide') || 'Official Guide Available'}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                {data.guideInfo.supportedLangs.map((lang: any, i: number) => {
                  const types = [];
                  if (lang.inPerson) types.push(t('guide_in_person') || 'In-Person');
                  if (lang.audio) types.push(t('guide_audio') || 'Audio');
                  if (lang.written) types.push(t('guide_written') || 'Written');

                  if (types.length === 0) return null;

                  return (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', padding: '1rem', background: 'white', borderRadius: 12, border: '1px solid #f1f5f9', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                      <strong style={{ color: '#334155', marginBottom: 6 }}>{lang.language}</strong>
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>{types.join(' • ')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Meeting & Pickup Options */}
          {data.meetingInfo && data.meetingInfo.meetingType && data.meetingInfo.meetingType !== 'NONE' && (
            <div style={{ marginBottom: '3rem', padding: '1.5rem', background: '#f8fafc', borderRadius: 20, border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={24} style={{ color: 'var(--primary)' }} />
                {t('meeting_pickup') || 'Meeting & Pickup'}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {(data.meetingInfo.meetingType === 'PICKUP_ONLY' || data.meetingInfo.meetingType === 'MEET_OR_PICKUP') && (
                  <div style={{ paddingBottom: '1.5rem', borderBottom: (data.meetingInfo.meetingType === 'MEET_OR_PICKUP') ? '1px solid #e2e8f0' : 'none' }}>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.8rem', color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Check size={18} style={{ color: '#0f766e' }} /> {t('pickup_from') || 'Pickup From'}
                    </h4>
                    {data.meetingInfo.pickupGeneralAreas && data.meetingInfo.pickupSpecificLocs?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                        {data.meetingInfo.pickupSpecificLocs.map((loc: string) => (
                          <span key={loc} style={{ background: 'white', border: '1px solid #cbd5e1', padding: '0.4rem 0.8rem', borderRadius: 20, fontSize: '0.9rem', color: '#475569' }}>
                            {loc}
                          </span>
                        ))}
                      </div>
                    )}
                    {data.meetingInfo.pickupStartValue > 0 && (
                      <div style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        Pickup starts <strong>{data.meetingInfo.pickupStartValue} {data.meetingInfo.pickupStartUnit}</strong> before departure.
                      </div>
                    )}
                    {data.meetingInfo.pickupDetails && (
                      <div style={{ color: '#4b5563', fontSize: '0.9rem', background: 'white', padding: '1rem', borderRadius: 8, fontStyle: 'italic' }}>
                        {data.meetingInfo.pickupDetails}
                      </div>
                    )}
                  </div>
                )}

                {(data.meetingInfo.meetingType === 'MEET_AT_POINT' || data.meetingInfo.meetingType === 'MEET_OR_PICKUP') && data.meetingInfo.meetingPoints?.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={18} style={{ color: '#0f766e' }} /> {t('meet_at') || 'Meet At'}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {data.meetingInfo.meetingPoints.map((mp: any, i: number) => (
                        <div key={i} style={{ padding: '1rem', background: 'white', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <strong style={{ display: 'block', color: '#1e293b', marginBottom: 4 }}>{mp.address}</strong>
                          {mp.instructions && <span style={{ color: '#64748b', fontSize: '0.9rem', display: 'block' }}>{mp.instructions}</span>}
                        </div>
                      ))}
                      {data.meetingInfo.meetingPoints.some((mp: any) => mp.lat && mp.lng) && (
                        <div style={{ marginTop: '1rem', borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0', background: '#f8fafc', height: 250 }} ref={meetingMapRef} />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Highlights */}
          <div style={{ marginBottom: '3rem' }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem' }}>{t('highlights') || 'Highlights'}</h3>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {data.highlights.map((h: string, i: number) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#4b5563' }}>
                  <Check size={18} style={{ color: 'var(--primary)' }} /> {h}
                </li>
              ))}
            </ul>
          </div>

          {/* Description */}
          {data.fullDesc && (
            <div style={{ marginBottom: '3rem' }}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem' }}>{t('description') || 'Description'}</h3>
              <div style={{ color: '#4b5563', lineHeight: 2 }} dangerouslySetInnerHTML={{ __html: sanitizeHtml(data.fullDesc) }} />
            </div>
          )}

          {/* Inclusions / Exclusions */}
          {(data.inclusions?.length > 0 || data.exclusions?.length > 0) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '3rem' }}>
              {data.inclusions?.length > 0 && (
                <div>
                  <h4 style={{ marginBottom: '1rem', fontWeight: 700 }}>{t('included') || "What's Included"}</h4>
                  <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {data.inclusions.map((item: string, i: number) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4b5563' }}>
                        <Check size={16} style={{ color: '#2ecc71' }} /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.exclusions?.length > 0 && (
                <div>
                  <h4 style={{ marginBottom: '1rem', fontWeight: 700 }}>{t('not_included') || 'Not Included'}</h4>
                  <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {data.exclusions.map((item: string, i: number) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4b5563' }}>
                        <X size={16} style={{ color: '#ff5a5f' }} /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Itinerary & Map */}
          <div style={{ marginBottom: '3rem' }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem' }}>{t('itinerary') || 'Route & Itinerary'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              <div>
                {data.itinerary.map((item: any, idx: number) => (
                  <div key={idx} style={{ display: 'flex', gap: '1rem', padding: '1rem', borderRadius: 15, marginBottom: 10, cursor: 'pointer', transition: '0.3s' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: item.type === 'pin-start' || idx === 0 ? '#ff5a5f' : 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, flexShrink: 0 }}>
                      {idx + 1}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{item.title || `Stop ${idx + 1}`}</h4>
                      <p style={{ margin: '5px 0', color: '#666' }}>{item.desc || ''}</p>
                      <span style={{ fontSize: '0.85rem', color: '#999', fontWeight: 600 }}>{item.duration || 'Flexible'}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div ref={mapRef} style={{ height: 400, borderRadius: 20, overflow: 'hidden', background: '#f0f0f0' }} />
            </div>
          </div>

          {/* Reviews */}
          <div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem' }}>
              {t('reviews_title') || 'Guest Reviews'} ({reviews.length})
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '2rem', padding: '2rem', background: '#fafafa', borderRadius: 20 }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--secondary)' }}>{avgRating}</div>
                <div style={{ color: '#ffb800' }}>{'★'.repeat(Math.round(Number(avgRating)))}</div>
              </div>
              <p style={{ color: '#666' }}>{t('based_on_reviews')?.replace('{count}', String(reviews.length)) || `Based on ${reviews.length} reviews`}</p>
            </div>

            {reviews.map((rev: any, idx: number) => {
              const colors = ['purple', 'blue', 'orange', 'green'];
              const bgColors: Record<string, string> = { purple: '#9b59b6', blue: '#3498db', orange: '#e67e22', green: '#27ae60' };
              const col = colors[idx % colors.length];
              return (
                <div key={rev.id || idx} style={{ padding: '1.5rem', marginBottom: '1rem', background: 'white', borderRadius: 16, border: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: bgColors[col], display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700 }}>
                      {(rev.user?.name || rev.userName)?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--primary)' }}>{rev.user?.name || rev.userName || 'Guest'}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#999' }}>{rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : rev.date} - {t('verified_booking') || 'Verified Booking'}</div>
                    </div>
                  </div>
                  <div style={{ color: '#ffb800', marginBottom: '0.5rem' }}>{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</div>
                  <p style={{ color: '#4b5563', lineHeight: 1.8 }}>{rev.comment || rev.text}</p>
                  
                  {rev.images && rev.images.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '1rem', flexWrap: 'wrap' }}>
                      {rev.images.map((img: string, i: number) => (
                        <div 
                          key={i} 
                          onClick={() => {
                            setReviewLightboxImages(rev.images);
                            setReviewLightboxIdx(i);
                            setReviewLightboxOpen(true);
                          }}
                          style={{ width: 80, height: 80, borderRadius: 8, overflow: 'hidden', cursor: 'pointer', border: '1px solid #eee' }}
                        >
                          <img src={img} alt="Review attachment" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Admin Reply */}
                  {rev.adminReply && (
                    <div style={{ marginTop: '1.5rem', background: '#f8fafc', padding: '1.5rem', borderRadius: 12, borderLeft: '4px solid var(--primary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.5rem' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' }}>
                          S
                        </div>
                        <div>
                          <strong style={{ color: '#1e293b', display: 'block', fontSize: '0.95rem' }}>{rev.adminName || 'SeaLand Trip'}</strong>
                          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{rev.adminReplyDate} - Manager</span>
                        </div>
                      </div>
                      <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, margin: 0, paddingLeft: '2.8rem' }}>
                        {rev.adminReply}
                      </p>
                    </div>
                  )}

                  {/* Inline Admin Reply Form */}
                  {isAdmin && (
                    <div style={{ marginTop: '1rem' }}>
                      {inlineReplyId === rev.id ? (
                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 12, border: '1px solid #e2e8f0' }}>
                          <textarea
                            value={inlineReplyText}
                            onChange={(e) => setInlineReplyText(e.target.value)}
                            placeholder="Write your official response..."
                            rows={3}
                            style={{ width: '100%', padding: '0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', resize: 'vertical', fontFamily: 'inherit', marginBottom: '0.5rem', outline: 'none' }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn btn-ghost" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setInlineReplyId(null)}>Cancel</button>
                            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => submitInlineReply(rev.id)}>Post Reply</button>
                          </div>
                        </div>
                      ) : (
                        <button
                          className="btn btn-ghost"
                          style={{ color: 'var(--primary)', fontSize: '0.85rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            setInlineReplyId(rev.id);
                            setInlineReplyText(rev.adminReply || '');
                          }}
                        >
                          <MessageSquare size={14} /> {rev.adminReply ? 'Edit Reply' : 'Reply to Review'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Review Form */}
            {user && (
              <form onSubmit={submitReview} style={{ marginTop: '2rem', padding: '2rem', background: '#fafafa', borderRadius: 20 }}>
                <h4 style={{ marginBottom: '1rem' }}>{t('write_review') || 'Write a Review'}</h4>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', marginBottom: 4 }}>{t('overall_rating') || 'Overall'}</label>
                    <select value={reviewForm.rating} onChange={e => setReviewForm(p => ({ ...p, rating: Number(e.target.value) }))} style={{ padding: '0.5rem', borderRadius: 8, border: '1px solid #ddd' }}>
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}
                    </select>
                  </div>
                </div>

                {/* Image Upload Area */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', marginBottom: 8 }}>
                    {t('add_photos') || 'Add Photos'} <span style={{ color: '#999', fontSize: '0.8rem', fontWeight: 400 }}>(Max 3)</span>
                  </label>
                  
                  {reviewForm.images.length > 0 && (
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {reviewForm.images.map((img, idx) => (
                        <div key={idx} style={{ position: 'relative', width: 80, height: 80, borderRadius: 8, overflow: 'hidden', border: '1px solid #ddd' }}>
                          <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button 
                            type="button" 
                            onClick={() => setReviewForm(p => ({ ...p, images: p.images.filter((_, i) => i !== idx) }))}
                            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 12 }}>
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {reviewForm.images.length < 3 && (
                    <div>
                      <input 
                        type="file" 
                        accept="image/*" 
                        multiple 
                        onChange={handleImageUpload} 
                        id="review-image-upload" 
                        style={{ display: 'none' }} 
                      />
                      <label 
                        htmlFor="review-image-upload" 
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.5rem 1rem', background: 'white', border: '1px dashed #ccc', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem', color: '#666', transition: 'all 0.2s' }}>
                        <Plus size={16} /> {t('upload_photo') || 'Upload Photo'}
                      </label>
                    </div>
                  )}
                </div>

                <textarea value={reviewForm.text} onChange={e => setReviewForm(p => ({ ...p, text: e.target.value }))} placeholder={t('review_placeholder') || 'Share your experience...'}
                  rows={4} required style={{ width: '100%', padding: '1rem', borderRadius: 12, border: '1px solid #ddd', outline: 'none', resize: 'vertical', marginBottom: '1rem' }} />
                <button type="submit" className="btn btn-primary" style={{ padding: '1rem 2rem' }}>{t('submit_review') || 'Submit Review'}</button>
              </form>
            )}
          </div>
        </div>

        {/* Booking Sidebar */}
        <div style={{ position: 'sticky', top: 120, background: 'white', borderRadius: 24, padding: '2rem', boxShadow: '0 10px 40px rgba(0,0,0,0.08)' }}>

          {data.customTag && (
            <div style={{
              position: 'absolute', top: -15, right: -15, background: 'var(--secondary)', color: 'white', padding: '0.4rem 1rem', borderRadius: 20, boxShadow: '0 4px 15px rgba(0,0,0,0.15)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px'
            }}>
              {data.customTag}
            </div>
          )}

          {data.isGroupPackage && originalPrice > data.price && (
            <div style={{ marginBottom: '-6px' }}>
              <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '1rem' }}>{formatPrice(originalPrice)}</span>
              <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700, marginLeft: '8px' }}>
                SAVE {Math.round((1 - data.price / originalPrice) * 100)}%
              </span>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '2rem' }}>
            <span style={{ fontSize: '0.9rem', color: '#666' }}>{t('from')}</span>
            {data.pricingType === 'PER_HOUR' ? (
              <>
                {data.basePriceDiscount > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ textDecoration: 'line-through', color: '#999', fontSize: '1.2rem', fontWeight: 600 }}>{formatPrice(data.basePrice)}</span>
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: data.isGroupPackage ? '#ff3b30' : 'var(--secondary)' }}>{formatPrice(data.basePrice * (1 - data.basePriceDiscount / 100))}</span>
                    <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', width: 'fit-content' }}>
                      SAVE {data.basePriceDiscount}%
                    </span>
                  </div>
                ) : (
                  <span style={{ fontSize: '2rem', fontWeight: 800, color: data.isGroupPackage ? '#ff3b30' : 'var(--secondary)' }}>{formatPrice(data.basePrice)}</span>
                )}
                <span style={{ fontSize: '0.85rem', color: '#999' }}>/ {t('per_hour') || "per hour"}</span>
              </>
            ) : (
              <>
                {(data.adultDiscount > 0) ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ textDecoration: 'line-through', color: '#999', fontSize: '1.2rem', fontWeight: 600 }}>{formatPrice(data.adultPrice || data.price)}</span>
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: data.isGroupPackage ? '#ff3b30' : 'var(--secondary)' }}>{formatPrice((data.adultPrice || data.price) * (1 - data.adultDiscount / 100))}</span>
                    <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', width: 'fit-content' }}>
                      SAVE {data.adultDiscount}%
                    </span>
                  </div>
                ) : (
                  <span style={{ fontSize: '2rem', fontWeight: 800, color: data.isGroupPackage ? '#ff3b30' : 'var(--secondary)' }}>{formatPrice((data.adultPrice || data.price) * (1 - (data.adultDiscount || 0) / 100))}</span>
                )}
                <span style={{ fontSize: '0.85rem', color: '#999' }}>/ {t('per_person') || "per person"}</span>
              </>
            )}
          </div>

          <form id="booking-form" onSubmit={handleBooking}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.85rem', display: 'block', marginBottom: 6 }}>{t('select_date') || 'Select Date'}</label>
              <input type="date" min={today} value={bookDate} onChange={e => setBookDate(e.target.value)}
                style={{ width: '100%', padding: '0.8rem', borderRadius: 12, border: '1px solid #eee', outline: 'none' }} />
            </div>

            {data.pricingType === 'PER_HOUR' ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid #f0f0f0' }}>
                <div>
                  <strong style={{ fontSize: '0.95rem' }}>{t('hours_label') || "Hours"}</strong>
                  <p style={{ fontSize: '0.8rem', color: '#999', margin: 0 }}>{t('min_one_hour') || "Minimum 1 hour"}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <button type="button" className="cnt-btn dec" disabled={(counts as any)['hours'] <= 1}
                    onClick={() => updateCount('hours', false)}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Minus size={14} />
                  </button>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{(counts as any)['hours']}</span>
                  <button type="button" className="cnt-btn inc"
                    onClick={() => updateCount('hours', true)}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            ) : [
              { type: 'adult', label: t('adults') || 'Adults', sub: t('age_13_plus') || 'Age 13+', min: 1 },
              { type: 'child', label: t('children') || 'Children', sub: t('age_2_12') || 'Age 2-12', min: 0 },
              { type: 'infant', label: t('infants') || 'Infants', sub: t('under_2') || 'Under 2', min: 0 },
            ].map(({ type, label, sub, min }) => (
              <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid #f0f0f0' }}>
                <div>
                  <strong style={{ fontSize: '0.95rem' }}>{label}</strong>
                  <p style={{ fontSize: '0.8rem', color: '#999', margin: 0 }}>{sub}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <button type="button" className="cnt-btn dec" disabled={(counts as any)[type] <= min}
                    onClick={() => updateCount(type, false)}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Minus size={14} />
                  </button>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{(counts as any)[type]}</span>
                  <button type="button" className="cnt-btn inc"
                    onClick={() => updateCount(type, true)}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #ddd', background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '1.5rem 0', fontWeight: 700 }}>
              <span>{t('total') || 'Total'}</span>
              <span style={{ fontSize: '1.3rem', color: 'var(--primary)' }}>{formatPrice(totalPrice)}</span>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1.2rem', fontWeight: 700 }}>
              {t('add_to_cart') || 'Add to Cart'}
            </button>
          </form>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setLightboxOpen(false)}>
          <button onClick={(e) => { e.stopPropagation(); setLightboxIdx(i => (i - 1 + gallery.length) % gallery.length); }}
            style={{ position: 'absolute', left: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={24} />
          </button>
          <img src={gallery[lightboxIdx]} alt="" style={{ maxWidth: '85vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 12 }} onClick={e => e.stopPropagation()} />
          <button onClick={(e) => { e.stopPropagation(); setLightboxIdx(i => (i + 1) % gallery.length); }}
            style={{ position: 'absolute', right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ChevronRight size={24} />
          </button>
          <button onClick={() => setLightboxOpen(false)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} />
          </button>
          <div style={{ position: 'absolute', bottom: 20, color: 'white', fontWeight: 600 }}>{lightboxIdx + 1} / {gallery.length}</div>
        </div>
      )}

      {/* Review Image Lightbox */}
      {reviewLightboxOpen && reviewLightboxImages.length > 0 && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setReviewLightboxOpen(false)}>
          {reviewLightboxImages.length > 1 && (
            <button onClick={(e) => { e.stopPropagation(); setReviewLightboxIdx(i => (i - 1 + reviewLightboxImages.length) % reviewLightboxImages.length); }}
              style={{ position: 'absolute', left: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronLeft size={24} />
            </button>
          )}
          <img src={reviewLightboxImages[reviewLightboxIdx]} alt="" style={{ maxWidth: '85vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 12 }} onClick={e => e.stopPropagation()} />
          {reviewLightboxImages.length > 1 && (
            <button onClick={(e) => { e.stopPropagation(); setReviewLightboxIdx(i => (i + 1) % reviewLightboxImages.length); }}
              style={{ position: 'absolute', right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ChevronRight size={24} />
            </button>
          )}
          <button onClick={() => setReviewLightboxOpen(false)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} />
          </button>
          {reviewLightboxImages.length > 1 && (
            <div style={{ position: 'absolute', bottom: 20, color: 'white', fontWeight: 600 }}>{reviewLightboxIdx + 1} / {reviewLightboxImages.length}</div>
          )}
        </div>
      )}

      {/* Share Modal */}
      {shareModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShareModalOpen(false)}>
          <div style={{ width: '90%', maxWidth: '450px', background: 'white', borderRadius: 24, padding: '2rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setShareModalOpen(false)}
              style={{ position: 'absolute', top: 15, right: 15, background: '#f1f5f9', border: 'none', color: '#64748b', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} />
            </button>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', marginBottom: '1.5rem', color: 'var(--secondary)', textAlign: 'center' }}>{t('share_tour') || 'Share this tour'}</h3>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', background: '#f8fafc', padding: '0.4rem', borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <div style={{ flex: 1, padding: '0.6rem 1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#64748b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <LinkIcon size={16} /> {currentUrl}
              </div>
              <button onClick={handleCopyLink} style={{ padding: '0.6rem 1.2rem', background: copied ? '#22c55e' : 'var(--secondary)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, transition: '0.2s' }}>
                {copied ? <><Check size={16} /> {t('copied') || 'Copied!'}</> : <><Copy size={16} /> {t('copy_link') || 'Copy'}</>}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <a href={shareUrls.facebook} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#1877f2', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Facebook size={20} /> Facebook
              </a>
              <a href={shareUrls.twitter} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#000000', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Twitter size={20} /> X
              </a>
              <a href={shareUrls.whatsapp} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#25d366', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <MessageCircle size={20} /> WhatsApp
              </a>
              <a href={shareUrls.email} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, color: '#ef4444', textDecoration: 'none', fontWeight: 600, transition: '0.2s' }}>
                <Mail size={20} /> Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {videoModalOpen && data.videoUrl && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setVideoModalOpen(false)}>
          <button onClick={() => setVideoModalOpen(false)}
            style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: 40, height: 40, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100001 }}>
            <X size={20} />
          </button>
          <div style={{ width: '90%', maxWidth: '1000px', aspectRatio: '16/9', background: '#000', borderRadius: 12, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <iframe
              src={getEmbedUrl(data.videoUrl)}
              title="Tour Video"
              style={{ width: '100%', height: '100%', border: 'none' }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          </div>
        </div>
      )}
    </>
  );
}
