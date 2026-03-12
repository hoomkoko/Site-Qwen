'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { State } from '@/lib/state';
import { sanitizeHtml } from '@/lib/security';
import { toast } from '@/components/Toast';
import '@/styles/details.css';
import {
  Heart, Star, Clock, MapPin, Users, Languages, ChevronLeft, ChevronRight,
  Check, X, Play, Minus, Plus, Ship, Anchor, CircleDot, Octagon, MessageSquare,
} from 'lucide-react';

export default function TourDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useI18n();
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useCart();
  const { user } = useAuth();

  const tourId = Number(params.id);
  const allTours = State.getTours();
  const tour = allTours.find((t: any) => t.id === tourId) || allTours[0];

  if (!tour) return (
    <div className="container" style={{ padding: '10rem 0', textAlign: 'center' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Tour Not Found</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>The tour you&apos;re looking for doesn&apos;t exist or has been removed.</p>
      <Link href="/tours" className="btn btn-primary">Browse All Tours</Link>
    </div>
  );

  const data = {
    ...tour,
    reviews_count: tour.reviews || 0,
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

  /* Booking Form */
  const [counts, setCounts] = useState({ adult: 2, child: 0, infant: 0 });
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split('T')[0]);
  const today = new Date().toISOString().split('T')[0];

  const updateCount = (type: string, inc: boolean) => {
    setCounts(prev => {
      const val = (prev as any)[type];
      if (inc) return { ...prev, [type]: val + 1 };
      if (type === 'adult' && val <= 1) return prev;
      if (val <= 0) return prev;
      return { ...prev, [type]: val - 1 };
    });
  };

  const totalPrice = (counts.adult * data.price) + (counts.child * data.price * 0.5);

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    addToCart({
      tourId: data.id,
      title: data.title,
      image: data.mainImage,
      price: data.price,
      date: bookDate,
      adults: counts.adult,
      children: counts.child,
      infants: counts.infant,
      total: totalPrice,
    });
    toast(t('added_to_cart') || 'Added to cart!', 'success');
  };

  /* Lightbox */
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);

  /* Reviews */
  const [reviews, setReviews] = useState<any[]>(State.getReviews(data.id));
  const [reviewForm, setReviewForm] = useState({ rating: 5, guideRating: 0, shuttleRating: 0, valueRating: 0, text: '' });

  const submitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast(t('login_required') || 'Please login first', 'warning'); return; }
    State.addReview({
      tourId: data.id,
      userName: user.name,
      rating: reviewForm.rating,
      guideRating: reviewForm.guideRating,
      shuttleRating: reviewForm.shuttleRating,
      valueRating: reviewForm.valueRating,
      text: reviewForm.text,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    });
    setReviews(State.getReviews(data.id));
    setReviewForm({ rating: 5, guideRating: 0, shuttleRating: 0, valueRating: 0, text: '' });
  };

  /* Map */
  const mapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mapRef.current || typeof window === 'undefined') return;
    let mapInstance: any = null;
    const loadMap = async () => {
      const L = (await import('leaflet')).default;
      // @ts-expect-error -- CSS import for leaflet styles
      await import('leaflet/dist/leaflet.css');

      if (!mapRef.current) return;

      const points = data.itinerary.filter((i: any) => i.coords).map((i: any) => i.coords);
      if (points.length === 0) return;

      mapInstance = L.map(mapRef.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: false });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);

      const bounds = L.latLngBounds(points);
      const usedCoords: Record<string, number> = {};

      data.itinerary.forEach((item: any, idx: number) => {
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
    loadMap();
    return () => { if (mapInstance) { mapInstance.remove(); mapInstance = null; } };
  }, [data.itinerary]);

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
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.5rem', color: 'var(--secondary)', marginBottom: '0.5rem' }}>{data.title}</h1>
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', color: '#666' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Star size={16} style={{ fill: '#ffb800', color: '#ffb800' }} /> {data.rating} ({data.reviews_count} {reviewLabel})</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={16} /> {data.duration}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={16} /> {data.location}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className={`wishlist-btn-large${wishlisted ? ' active' : ''}`} onClick={() => toggleWishlist(data.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, borderRadius: 50, padding: '0.8rem 1.5rem', background: 'white', border: '1px solid #ddd', fontWeight: 600, cursor: 'pointer', color: 'var(--secondary)', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
              <Heart size={20} style={wishlisted ? { fill: '#ff5a5f', color: '#ff5a5f' } : {}} /> {t('save') || 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '3rem', alignItems: 'start', paddingBottom: '6rem' }}>
        {/* Left */}
        <div>
          {/* Gallery */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: gallery.length > 1 ? '2fr 1fr' : '1fr', gap: '0.5rem', borderRadius: 24, overflow: 'hidden', cursor: 'pointer', height: gallery.length > 1 ? 480 : 400 }} onClick={() => { setLightboxOpen(true); setLightboxIdx(0); }}>
              <img src={gallery[0]} alt={data.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {gallery.length > 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
                  {gallery[1] && <img src={gallery[1]} alt="Gallery" style={{ flex: 1, width: '100%', objectFit: 'cover', minHeight: 0 }} />}
                  {gallery[2] && (
                    <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
                      <img src={gallery[2]} alt="Gallery" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      {gallery.length > 3 && (
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                          <span style={{ fontSize: '2rem', fontWeight: 700 }}>+{gallery.length - 3}</span>
                          <small>{t('all_photos') || 'All photos'}</small>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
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
                      {rev.userName?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <strong style={{ color: 'var(--primary)' }}>{rev.userName}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#999' }}>{rev.date} - {t('verified_booking') || 'Verified Booking'}</div>
                    </div>
                  </div>
                  <div style={{ color: '#ffb800', marginBottom: '0.5rem' }}>{'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}</div>
                  <p style={{ color: '#4b5563', lineHeight: 1.8 }}>{rev.text}</p>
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
                <textarea value={reviewForm.text} onChange={e => setReviewForm(p => ({ ...p, text: e.target.value }))} placeholder={t('review_placeholder') || 'Share your experience...'}
                  rows={4} required style={{ width: '100%', padding: '1rem', borderRadius: 12, border: '1px solid #ddd', outline: 'none', resize: 'vertical', marginBottom: '1rem' }} />
                <button type="submit" className="btn btn-primary" style={{ padding: '1rem 2rem' }}>{t('submit_review') || 'Submit Review'}</button>
              </form>
            )}
          </div>
        </div>

        {/* Booking Sidebar */}
        <div style={{ position: 'sticky', top: 120, background: 'white', borderRadius: 24, padding: '2rem', boxShadow: '0 10px 40px rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '2rem' }}>
            <span style={{ fontSize: '0.9rem', color: '#666' }}>{t('from')}</span>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--secondary)' }}>{formatPrice(data.price)}</span>
            <span style={{ fontSize: '0.85rem', color: '#999' }}>/ {t('person') || 'person'}</span>
          </div>

          <form id="booking-form" onSubmit={handleBooking}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.85rem', display: 'block', marginBottom: 6 }}>{t('select_date') || 'Select Date'}</label>
              <input type="date" min={today} value={bookDate} onChange={e => setBookDate(e.target.value)}
                style={{ width: '100%', padding: '0.8rem', borderRadius: 12, border: '1px solid #eee', outline: 'none' }} />
            </div>

            {[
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
    </>
  );
}
