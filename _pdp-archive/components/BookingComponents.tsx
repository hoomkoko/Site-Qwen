'use client';
import React from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check, Trophy, Users, Languages, ChevronDown, MessageCircle, Link as LinkIcon, Minus, Plus } from 'lucide-react';
import { DatePicker } from './DatePicker';
import type { UseBookingStateResult, BookingCounts } from '../hooks/useBookingState';

/* eslint-disable @typescript-eslint/no-explicit-any */

function snapshotPopupPos(ref: React.RefObject<HTMLElement | null>): React.CSSProperties {
  if (!ref.current) return {};
  const r = ref.current.getBoundingClientRect();
  return { position: 'fixed', top: r.bottom + 8, left: r.left, width: r.width, zIndex: 100003 };
}

/* ==== BOOKING SIDEBAR CARD ==== */
interface BookingSidebarCardProps {
  tour: any;
  booking: UseBookingStateResult;
  timeSlots: string[];
  availableLanguages: string[];
  tourAddons: { id: string; label: string; price: number; perPerson: boolean }[];
  bookingQuestions: { question: string; required: boolean }[];
  totalPrice: number;
  addonsTotal: number;
  formatPrice: (n: number) => string;
  handleBooking: () => boolean;
  t: (key: string) => string;
}

export function BookingSidebarCard({
  tour, booking, timeSlots, availableLanguages, tourAddons, bookingQuestions,
  totalPrice, addonsTotal, formatPrice, handleBooking, t,
}: BookingSidebarCardProps) {
  const router = useRouter();
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  const {
    counts, bookDate, selectedOptionId, availabilityChecked,
    selectedTime, selectedLang, selectedAddons,
    bookingAnswers, guestsOpen, dateOpen, langOpen,
    guestsPos, datePos, langPos,
    guestsPillRef, datePillRef, langPillRef,
    setBookDate, setSelectedOptionId, setAvailabilityChecked,
    setSelectedTime, setSelectedLang, setSelectedAddons, setBookingAnswers,
    setGuestsOpen, setDateOpen, setLangOpen,
    setGuestsPos, setDatePos, setLangPos,
    updateCount,
  } = booking;

  const tourOptions: any[] = tour?.options || [];
  const activeOption = tourOptions.length > 0 ? tourOptions[selectedOptionId] : null;
  const today = new Date().toISOString().split('T')[0];

  const guestLabel = tour?.pricingType === 'PER_HOUR'
    ? `${counts.hours} hour${counts.hours !== 1 ? 's' : ''}`
    : `Adult x ${counts.adult}${counts.child > 0 ? `, Child x ${counts.child}` : ''}${counts.infant > 0 ? `, Infant x ${counts.infant}` : ''}`;

  const dateLabelText = bookDate
    ? new Date(bookDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Select date';

  const langLabel = selectedLang || availableLanguages[0] || 'English';

  // Price display helpers
  const baseDisplayPrice = activeOption
    ? activeOption.price
    : (tour?.adultPrice || tour?.price || tour?.basePrice || 0);
  const discPct = activeOption ? 0 : (tour?.adultDiscount || tour?.basePriceDiscount || 0);
  const finalDisplayPrice = discPct > 0 ? baseDisplayPrice * (1 - discPct / 100) : baseDisplayPrice;
  const otaP = tour?.otaPrice || 0;

  // Loyalty points
  const adultBase = activeOption ? activeOption.price : (tour?.adultPrice || tour?.price || 0);
  const loyaltyPts = Math.floor(adultBase * counts.adult * 10);

  return (
    <>
    <div className="pdp-booking">
      {/* Price header */}
      <div className="pdp-booking__header">
        {tour?.customTag === 'SELL_OUT' && (
          <span className="pdp-booking__sell-out">Likely to sell out</span>
        )}
        {tour?.customTag && tour.customTag !== 'SELL_OUT' && (
          <span className="pdp-booking__custom-tag">{tour.customTag}</span>
        )}
        <div className="pdp-booking__price-row">
          <span className="pdp-booking__from">From</span>
          {otaP > 0 && otaP > finalDisplayPrice && (
            <span className="pdp-booking__ota-price">
              {formatPrice(otaP)} <span className="pdp-booking__ota-label">on GYG</span>
            </span>
          )}
          {discPct > 0 && !otaP && (
            <span className="pdp-booking__old-price">{formatPrice(baseDisplayPrice)}</span>
          )}
          <span className={`pdp-booking__main-price${tour?.isGroupPackage ? ' pdp-booking__main-price--combo' : ''}`}>
            {formatPrice(finalDisplayPrice)}
          </span>
          <span className="pdp-booking__per">
            {activeOption?.pricingType === 'PER_GROUP' ? '/ group' : tour?.pricingType === 'PER_HOUR' ? '/ hour' : '/ person'}
          </span>
          {otaP > 0 && otaP > finalDisplayPrice && (
            <span className="pdp-booking__save-tag">Save {Math.round((1 - finalDisplayPrice / otaP) * 100)}% direct</span>
          )}
          {discPct > 0 && !otaP && (
            <span className="pdp-booking__save-tag">SAVE {discPct}%</span>
          )}
        </div>
        {loyaltyPts > 0 && (
          <div className="pdp-booking__loyalty">
            <Trophy size={12} /> Earn <strong>{loyaltyPts} SeaLand Club points</strong> with this booking
          </div>
        )}
      </div>

      {/* Step 1: Guests pill */}
      <div className="pdp-booking__pill-area">
        <button type="button" ref={guestsPillRef}
          className={`pdp-booking__guests-pill${guestsOpen ? ' pdp-booking__guests-pill--open' : ''}`}
          aria-expanded={guestsOpen}
          onClick={() => {
            const opening = !guestsOpen;
            setGuestsOpen(opening);
            setDateOpen(false);
            setLangOpen(false);
            if (opening) setGuestsPos(snapshotPopupPos(guestsPillRef));
          }}>
          <span className="pdp-booking__pill-left">
            <Users size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
            <span>
              <span className="pdp-booking__pill-sublabel">Participants</span>
              <span className="pdp-booking__pill-value">{guestLabel}</span>
            </span>
          </span>
          <ChevronDown size={16} color="#94a3b8" />
        </button>

        {guestsOpen && typeof document !== 'undefined' && createPortal(
          <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setGuestsOpen(false)} aria-hidden />
            <div style={{ ...guestsPos, zIndex: 100003 }}>
              <div className="pdp-booking__popup">
                {tour?.pricingType === 'PER_HOUR' ? (
                  <CounterRow label="Hours" sub="Minimum 1 hour" value={counts.hours} min={1} onDec={() => updateCount('hours', false)} onInc={() => updateCount('hours', true)} />
                ) : (
                  <>
                    <CounterRow label="Adult" sub="Age 13+" value={counts.adult} min={1} onDec={() => updateCount('adult', false)} onInc={() => updateCount('adult', true)} />
                    <CounterRow label="Child" sub="Age 2–12" value={counts.child} min={0} onDec={() => updateCount('child', false)} onInc={() => updateCount('child', true)} />
                    <CounterRow label="Infant" sub="Under 2" value={counts.infant} min={0} onDec={() => updateCount('infant', false)} onInc={() => updateCount('infant', true)} />
                  </>
                )}
                <button type="button" className="pdp-booking__popup-cta" onClick={() => setGuestsOpen(false)}>Continue</button>
              </div>
            </div>
          </>,
          document.body
        )}
      </div>

      {/* Step 2: Date pill */}
      <div className="pdp-booking__pill-area">
        <button type="button" ref={datePillRef}
          className={`pdp-booking__date-pill${dateOpen ? ' pdp-booking__date-pill--open' : ''}`}
          aria-expanded={dateOpen}
          aria-label="Select booking date"
          onClick={() => {
            const opening = !dateOpen;
            setDateOpen(opening);
            setGuestsOpen(false);
            setLangOpen(false);
            if (opening) setDatePos(snapshotPopupPos(datePillRef));
          }}>
          <span className="pdp-booking__pill-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>
              <span className="pdp-booking__pill-sublabel">Date</span>
              <span className="pdp-booking__pill-value">{dateLabelText}</span>
            </span>
          </span>
          <ChevronDown size={16} color="#94a3b8" />
        </button>

        {dateOpen && typeof document !== 'undefined' && createPortal(
          <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setDateOpen(false)} aria-hidden />
            <div style={{ ...datePos, zIndex: 100003 }}>
              <div className="pdp-booking__popup">
                <DatePicker
                  value={bookDate}
                  min={today}
                  inline
                  onChange={d => {
                    setBookDate(d);
                    setAvailabilityChecked(false);
                    setSelectedTime(null);
                    setDateOpen(false);
                  }}
                  availableDays={tour?.schedule?.days || tour?.availableDays || [0, 1, 2, 3, 4, 5, 6]}
                />
              </div>
            </div>
          </>,
          document.body
        )}
      </div>

      {/* Step 3: Language pill */}
      <div className="pdp-booking__pill-area" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" ref={langPillRef}
          className={`pdp-booking__pill${langOpen ? ' pdp-booking__pill--open' : ''}`}
          aria-expanded={langOpen}
          aria-label="Select language"
          onClick={() => {
            const opening = !langOpen;
            setLangOpen(opening);
            setGuestsOpen(false);
            setDateOpen(false);
            if (opening) setLangPos(snapshotPopupPos(langPillRef));
          }}>
          <Languages size={16} />
          <span className="pdp-booking__pill-text">{langLabel}</span>
          <ChevronDown size={16} className="pdp-booking__pill-chevron" />
        </button>

        {langOpen && typeof document !== 'undefined' && createPortal(
          <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => setLangOpen(false)} aria-hidden />
            <div style={{ ...langPos, zIndex: 100003 }}>
              <div className="pdp-booking__popup">
                {availableLanguages.map(lang => {
                  const active = langLabel === lang;
                  return (
                    <button key={lang} type="button"
                      className={`pdp-booking__lang-option${active ? ' pdp-booking__lang-option--active' : ''}`}
                      onClick={() => { setSelectedLang(lang); setLangOpen(false); }}>
                      <span>{lang}</span>
                      {active && <Check size={14} strokeWidth={3} />}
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
        <div className="pdp-booking__check">
          <button type="button" className="pdp-booking__check-cta"
            onClick={() => {
              setAvailabilityChecked(true);
              if (!selectedTime && timeSlots.length > 0) setSelectedTime(timeSlots[0]);
              if (!selectedLang && availableLanguages.length > 0) setSelectedLang(availableLanguages[0]);
              document.getElementById('options')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}>
            Check availability
          </button>
        </div>
      )}

      {/* Revealed section after availability check */}
      {availabilityChecked && (
        <div className="pdp-booking__revealed">
          {/* Tour option selector (inline, compact) */}
          {tourOptions.length > 0 && (
            <div className="pdp-booking__step-block">
              <p className="pdp-booking__step-label">Choose option</p>
              <div className="pdp-booking__options-mini">
                {tourOptions.map((opt: any, idx: number) => (
                  <button key={idx} type="button"
                    className={`pdp-booking__option-mini${idx === selectedOptionId ? ' pdp-booking__option-mini--active' : ''}`}
                    onClick={() => { setSelectedOptionId(idx); setSelectedTime(null); setSelectedLang(null); }}>
                    <span>{opt.title || opt.label || `Option ${idx + 1}`}</span>
                    <span className="pdp-booking__option-mini-price">{formatPrice(opt.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Time slots */}
          {timeSlots.length > 0 && (
            <div className="pdp-booking__step-block">
              <p className="pdp-booking__step-label"><span className="pdp-booking__step-num">4</span> Select time</p>
              <div className="pdp-booking__time-grid" role="group" aria-label="Available time slots">
                {timeSlots.map(slot => (
                  <button key={slot} type="button"
                    className={`pdp-booking__time-slot${selectedTime === slot ? ' pdp-booking__time-slot--active' : ''}`}
                    aria-pressed={selectedTime === slot}
                    onClick={() => setSelectedTime(slot)}>
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add-ons */}
          {tourAddons.length > 0 && (
            <div className="pdp-booking__step-block">
              <p className="pdp-booking__step-label">Optional extras</p>
              {tourAddons.map(addon => {
                const checked = selectedAddons.includes(addon.id);
                return (
                  <label key={addon.id} className="pdp-booking__addon">
                    <input type="checkbox" checked={checked}
                      aria-label={addon.label}
                      onChange={() => setSelectedAddons(prev =>
                        checked ? prev.filter(id => id !== addon.id) : [...prev, addon.id]
                      )}
                      style={{ display: 'none' }} />
                    <span className={`pdp-booking__addon-check${checked ? ' pdp-booking__addon-check--active' : ''}`}>
                      {checked && <Check size={10} strokeWidth={3} color="white" />}
                    </span>
                    <span className="pdp-booking__addon-label">{addon.label}</span>
                    <span className="pdp-booking__addon-price">+{formatPrice(addon.price)}{addon.perPerson ? '/pp' : ''}</span>
                  </label>
                );
              })}
            </div>
          )}

          {/* Booking questions */}
          {bookingQuestions.length > 0 && (
            <div className="pdp-booking__step-block">
              <p className="pdp-booking__step-label">Required info</p>
              {bookingQuestions.map(q => (
                <div key={q.question} className="pdp-booking__question">
                  <label htmlFor={`bq-${q.question}`}>{q.question}{q.required ? ' *' : ''}</label>
                  <input id={`bq-${q.question}`} type="text"
                    value={bookingAnswers[q.question] || ''}
                    required={q.required}
                    placeholder="Your answer..."
                    onChange={e => setBookingAnswers(prev => ({ ...prev, [q.question]: e.target.value }))} />
                </div>
              ))}
            </div>
          )}

          {/* Price breakdown */}
          <div className="pdp-booking__breakdown">
            {activeOption?.pricingType === 'PER_GROUP' ? (
              <div className="pdp-booking__line">
                <span>{activeOption.title || activeOption.label || 'Selected option'}</span>
                <span>{formatPrice(activeOption.price)}</span>
              </div>
            ) : (
              <>
                {counts.adult > 0 && (
                  <div className="pdp-booking__line">
                    <span>{counts.adult} Adult{counts.adult !== 1 ? 's' : ''} x {formatPrice(activeOption?.price || tour?.adultPrice || tour?.price || 0)}</span>
                    <span>{formatPrice(counts.adult * (activeOption?.price || tour?.adultPrice || tour?.price || 0))}</span>
                  </div>
                )}
                {counts.child > 0 && (
                  <div className="pdp-booking__line">
                    <span>{counts.child} Child{counts.child !== 1 ? 'ren' : ''} x {formatPrice(activeOption?.childPrice || tour?.childPrice || 0)}</span>
                    <span>{formatPrice(counts.child * (activeOption?.childPrice || tour?.childPrice || 0))}</span>
                  </div>
                )}
                {counts.infant > 0 && (
                  <div className="pdp-booking__line">
                    <span>{counts.infant} Infant{counts.infant !== 1 ? 's' : ''}</span>
                    <span style={{ color: 'var(--color-success)' }}>Free</span>
                  </div>
                )}
              </>
            )}
            {addonsTotal > 0 && (
              <div className="pdp-booking__line">
                <span>Extras</span><span>+{formatPrice(addonsTotal)}</span>
              </div>
            )}
            <div className="pdp-booking__total">
              <span>Total</span>
              <span>{formatPrice(totalPrice || (tour?.adultPrice || tour?.price || tour?.basePrice || 0))}</span>
            </div>
          </div>
        </div>
      )}

      {/* CTAs */}
      {availabilityChecked && (
        <div className="pdp-booking__ctas">
          <button type="button" className="pdp-booking__cta pdp-booking__cta--primary" onClick={handleBooking}>
            {uiText('add_to_cart', 'Add to Cart')}
          </button>
          <button type="button" className="pdp-booking__cta pdp-booking__cta--secondary"
            onClick={() => { if (handleBooking()) router.push('/checkout'); }}>
            {uiText('book_now', 'Book Now')}
          </button>
        </div>
      )}

      {/* Trust rows */}
      <div style={{ padding: '0.75rem 1.5rem 1rem', borderTop: '1px solid #f1f5f9' }}>
        <div className="pdp-booking__trust-row">
          <span className="material-symbols-outlined">check_circle</span>
          Free cancellation up to 24h
        </div>
        <div className="pdp-booking__trust-row">
          <span className="material-symbols-outlined">check_circle</span>
          Reserve now &amp; pay later
        </div>
      </div>
    </div>

    {/* Second card: support */}
    <div className="pdp-booking__support-card">
      <div className="pdp-booking__support-row">
        <span className="material-symbols-outlined">lock</span>
        <div>
          <span style={{ fontWeight: 700, display: 'block', fontSize: '0.8125rem', color: '#0f172a' }}>Secure checkout</span>
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>SSL encrypted payment</span>
        </div>
      </div>
      <div className="pdp-booking__support-row">
        <span className="material-symbols-outlined">support_agent</span>
        <div>
          <span style={{ fontWeight: 700, display: 'block', fontSize: '0.8125rem', color: '#0f172a' }}>24/7 Curator Support</span>
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>We&apos;re here whenever you need us</span>
        </div>
      </div>
    </div>

    {/* Plan links */}
    <div className="pdp-sidebar__links">
      <p className="pdp-sidebar__links-title">Plan your adventure:</p>
      <Link href="/contact" className="pdp-sidebar__link">
        <MessageCircle size={17} /> Contact Operator
      </Link>
      <button className="pdp-sidebar__link" onClick={() => {
        navigator.clipboard?.writeText(typeof window !== 'undefined' ? window.location.href : '');
      }}>
        <LinkIcon size={17} /> Share tour
      </button>
    </div>
    </>
  );
}

/* ==== INTERNAL COUNTER ROW (used in guest popover) ==== */
interface CounterRowProps {
  label: string;
  sub: string;
  value: number;
  min: number;
  onDec: () => void;
  onInc: () => void;
}

function CounterRow({ label, sub, value, min, onDec, onInc }: CounterRowProps) {
  return (
    <div className="pdp-booking__counter-row">
      <div>
        <span className="pdp-booking__counter-label">{label}</span>
        <span className="pdp-booking__counter-sub">({sub})</span>
      </div>
      <div className="pdp-booking__counter-controls">
        <button type="button" className="pdp-booking__counter-btn" disabled={value <= min} onClick={onDec} aria-label={`Decrease ${label}`}>
          <Minus size={13} />
        </button>
        <span className="pdp-booking__counter-val">{value}</span>
        <button type="button" className="pdp-booking__counter-btn" onClick={onInc} aria-label={`Increase ${label}`}>
          <Plus size={13} />
        </button>
      </div>
    </div>
  );
}

/* ==== MOBILE STICKY BAR ==== */
interface BookingMobileStickyBarProps {
  totalPrice: number;
  tour: any;
  formatPrice: (n: number) => string;
}

export function BookingMobileStickyBar({ totalPrice, tour, formatPrice }: BookingMobileStickyBarProps) {
  return (
    <div className="pdp-mobile-bar">
      <div>
        <div className="pdp-mobile-bar__from">From</div>
        <div className="pdp-mobile-bar__price">
          {formatPrice(totalPrice || tour?.basePrice || tour?.price || 0)}
        </div>
      </div>
      <button className="pdp-mobile-bar__cta"
        onClick={() => document.querySelector('.pdp-booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
        Reserve Now
      </button>
    </div>
  );
}

/* re-export BookingCounts for consumers */
export type { BookingCounts };
