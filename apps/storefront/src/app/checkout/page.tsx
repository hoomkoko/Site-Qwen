'use client';

import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import styles from './checkout.module.css';
import { useRouter } from 'next/navigation';
import { bookingsApi, toursApi, getCsrfToken, ApiBookingQuestion } from '@/lib/api-client';
import { isValidEmail } from '@/lib/security';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toast } from '@/components/Toast';
import {
  CheckoutCartItem,
  getPickupCoordinateAnswers,
  getPickupSystemQuestions,
  normalizeCheckoutCartItem,
  PICKUP_HOTEL_ADDRESS_QUESTION,
  PICKUP_LATITUDE_ANSWER,
  PICKUP_LONGITUDE_ANSWER,
} from '@/lib/checkout';
import { isPointInsidePickupGeofence } from '@/lib/geofence';
import { calculateCheckoutQuote } from '@/lib/pricing';
import { CheckoutConfirmation, ConfirmedBooking } from './components/CheckoutConfirmation';
import { InternationalPhoneInput } from './components/InternationalPhoneInput';
import { OrderSummary } from './components/OrderSummary';
import { PickupLocationPicker } from './components/PickupLocationPicker';
import { TermsAndConditionsModal } from './components/TermsAndConditionsModal';
import { CreditCard, Banknote, ShieldCheck, Check, ChevronRight } from 'lucide-react';

type CartItem = CheckoutCartItem;

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, removeFromCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Contact
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isGuest, setIsGuest] = useState(!user);

  // Booking questions
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, Record<string, string>>>(
    {}
  );

  // Payment
  const [paymentMethod, setPaymentMethod] = useState('iyzico');
  const [processing, setProcessing] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  // Iyzico form
  const [iyzicoFormHtml, setIyzicoFormHtml] = useState<string | null>(null);
  const iyzicoFormRef = useRef<HTMLDivElement>(null);

  // Promo
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState<{
    code: string;
    discount: number;
    type: 'pct' | 'fixed';
  } | null>(null);
  const [promoError, setPromoError] = useState('');

  // Cart timer (60 min)
  const [cartExpiresAt] = useState(() => Date.now() + 60 * 60 * 1000);

  // Confirmed booking for step 4
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBooking | null>(null);

  const cartItems: CartItem[] = (cart || []).map((item, index) =>
    normalizeCheckoutCartItem(item, `checkout-${index}`)
  );

  useEffect(() => {
    if (user) {
      const parts = (user.name || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      setEmail(user.email || '');
      setIsGuest(false);
    }
  }, [user]);

  // B16 — Record cart start time for abandoned cart recovery
  useEffect(() => {
    if (typeof localStorage !== 'undefined' && cartItems.length > 0) {
      if (!localStorage.getItem('sealand_cart_started')) {
        localStorage.setItem('sealand_cart_started', Date.now().toString());
      }
      if (email) localStorage.setItem('sealand_cart_email', email);
    }
  }, [cartItems.length, email]);

  // B16 — Send abandoned cart email when user leaves with items in cart
  useEffect(() => {
    if (step === 4 || cartItems.length === 0) return; // skip if completed or empty
    const sendAbandonedEmail = () => {
      const savedEmail = localStorage.getItem('sealand_cart_email');
      const started = localStorage.getItem('sealand_cart_started');
      if (!savedEmail || !started) return;
      const minutesAgo = (Date.now() - parseInt(started)) / 60000;
      if (minutesAgo < 5) return; // only send if they've been in checkout >5 min
      const alreadySent = localStorage.getItem('sealand_cart_email_sent');
      if (alreadySent && Date.now() - parseInt(alreadySent) < 3600000) return; // max 1 per hour
      localStorage.setItem('sealand_cart_email_sent', Date.now().toString());
      navigator.sendBeacon(
        '/api/cart/abandoned',
        JSON.stringify({
          email: savedEmail,
          items: cartItems.map((i) => ({ title: i.title || 'Tour', price: `€${i.total || 0}` })),
        })
      );
    };
    window.addEventListener('beforeunload', sendAbandonedEmail);
    return () => window.removeEventListener('beforeunload', sendAbandonedEmail);
  }, [step, cartItems]);

  // Iyzico script execution
  useEffect(() => {
    if (iyzicoFormHtml && iyzicoFormRef.current) {
      iyzicoFormRef.current.innerHTML = iyzicoFormHtml;
      const scripts = iyzicoFormRef.current.querySelectorAll('script');
      scripts.forEach((oldScript) => {
        const newScript = document.createElement('script');
        if (oldScript.src) newScript.src = oldScript.src;
        else newScript.textContent = oldScript.textContent;
        oldScript.parentNode?.replaceChild(newScript, oldScript);
      });
    }
  }, [iyzicoFormHtml]);

  // Promo codes — API-based validation
  const [promoLoading, setPromoLoading] = useState(false);

  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setPromoError('Please enter a promo code.');
      return;
    }
    setPromoLoading(true);
    try {
      const sub = cartItems.reduce((s, i) => s + (i.total || 0), 0);
      const csrfToken = getCsrfToken();
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        },
        body: JSON.stringify({ code, subtotal: sub }),
      });
      const data = await res.json();
      if (res.ok) {
        setPromoApplied({
          code: data.code,
          discount:
            data.discountType === 'PERCENTAGE' || data.discountType === 'PERCENT'
              ? data.discountValue
              : data.discount,
          type:
            data.discountType === 'PERCENTAGE' || data.discountType === 'PERCENT' ? 'pct' : 'fixed',
        });
        setPromoError('');
        toast(`Promo "${data.code}" applied!`, 'success');
      } else {
        setPromoError(data.error || 'Invalid promo code.');
        setPromoApplied(null);
      }
    } catch {
      setPromoError('Failed to validate promo code.');
      setPromoApplied(null);
    }
    setPromoLoading(false);
  };

  // Pricing
  const subtotal = cartItems.reduce((s, i) => s + (i.total || 0), 0);
  const quote = calculateCheckoutQuote(
    subtotal,
    promoApplied
      ? {
          discountType: promoApplied.type === 'pct' ? 'PERCENTAGE' : 'FIXED',
          discountValue: promoApplied.discount,
        }
      : null
  );
  const promoDisc = quote.promoDiscount;
  const tax = quote.tax;
  const total = quote.total;

  // Booking questions: fetch tour details for items
  const [allTours, setAllTours] = useState<
    Array<{
      id: string;
      bookingQuestions?: ApiBookingQuestion[];
      itinerary?: Array<{ desc?: string }>;
    }>
  >([]);
  useEffect(() => {
    toursApi
      .list({ limit: '50' })
      .then((res) => setAllTours(res.tours || []))
      .catch(() => {
        toast('Turlar yüklenemedi', 'error');
      });
  }, []);

  const getItemTour = useCallback(
    (item: CartItem) => allTours.find((t2) => t2.id === item.tourId),
    [allTours]
  );
  const getItemQuestions = useCallback(
    (item: CartItem) => {
      const tour = getItemTour(item);
      const optionQuestions = item.option?.bookingQuestions || [];
      const pickupQuestions = getPickupSystemQuestions(item.option);
      const tourQuestions = tour?.bookingQuestions || [];
      const seen = new Set<string>();
      return [...pickupQuestions, ...optionQuestions, ...tourQuestions]
        .map((q) => (typeof q === 'string' ? q : q.question || ''))
        .filter((question) => {
          const normalized = question.trim();
          if (!normalized || seen.has(normalized.toLowerCase())) return false;
          seen.add(normalized.toLowerCase());
          return true;
        });
    },
    [getItemTour]
  );

  const itemsWithQ = useMemo(
    () => cartItems.filter((item) => getItemQuestions(item).length > 0),
    [cartItems, getItemQuestions]
  );

  const hasQ = itemsWithQ.length > 0;

  // Step navigation
  const handleS1 = () => {
    if (!firstName || !email || !phone) {
      toast('Fill in all required fields.', 'warning');
      return;
    }
    if (!isValidEmail(email)) {
      toast('Invalid email address.', 'error');
      return;
    }
    setStep(hasQ ? 2 : 3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleS2 = () => {
    for (const item of itemsWithQ) {
      const questions = getItemQuestions(item);
      const key = String(item.cartId);
      for (const q of questions) {
        if (!questionAnswers[key]?.[q]?.trim()) {
          toast(`Please answer: "${q}"`, 'warning');
          return;
        }
      }
      if (item.option?.pickupEnabled && item.option.pickupGeofence) {
        const pickupPoint = getPickupCoordinateAnswers(questionAnswers[key]);
        if (!pickupPoint) {
          toast('Please select your hotel location on the pickup map.', 'warning');
          return;
        }
        if (!isPointInsidePickupGeofence(pickupPoint, item.option.pickupGeofence)) {
          toast('Selected pickup location is outside the configured pickup zone.', 'error');
          return;
        }
      }
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    if (processing) return;
    if (!agreedToTerms) {
      toast('Please agree to the Terms.', 'warning');
      return;
    }
    if (!cartItems.length) {
      toast('Cart is empty.', 'warning');
      return;
    }

    setProcessing(true);

    try {
      if (
        paymentMethod === 'iyzico' ||
        paymentMethod === 'card' ||
        paymentMethod === 'apple_pay' ||
        paymentMethod === 'google_pay'
      ) {
        // Iyzico payment flow
        const csrfTokenPay = getCsrfToken();
        const res = await fetch('/api/payments/initialize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(csrfTokenPay ? { 'x-csrf-token': csrfTokenPay } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({
            cartItems: cartItems.map((item) => ({
              cartId: item.cartId,
              tourId: item.tourId,
              adultCount: item.adultCount || 1,
              childCount: item.childCount || 0,
              infantCount: item.infantCount || 0,
              date: item.date || null,
              time: item.time || null,
              language: item.language || null,
              option: item.option || null,
              addons: item.addons || [],
              bookingAnswers: {
                ...(item.bookingAnswers || {}),
                ...(questionAnswers[item.cartId] || {}),
              },
            })),
            firstName,
            lastName,
            email,
            phone,
            promoCode: promoApplied?.code || null,
            promoDiscount: promoDisc,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          toast(data.error || 'Payment initialization failed', 'error');
          setProcessing(false);
          return;
        }
        setIyzicoFormHtml(data.checkoutFormContent);
      } else {
        // Cash payment
        const result = await bookingsApi.create({
          cartItems: cartItems.map((item) => ({
            cartId: item.cartId,
            tourId: item.tourId,
            date: item.date || null,
            time: item.time || null,
            language: item.language || null,
            option: item.option || null,
            addons: item.addons || [],
            bookingAnswers: {
              ...(item.bookingAnswers || {}),
              ...(questionAnswers[item.cartId] || {}),
            },
            adultCount: item.adultCount || 1,
            childCount: item.childCount || 0,
            infantCount: item.infantCount || 0,
          })),
          firstName,
          lastName,
          email,
          phone,
          promoCode: promoApplied?.code || undefined,
        });
        const bookingResults = result.bookings || [];
        const confirmedQuote = result.quote || quote;

        const firstTour = getItemTour(cartItems[0]);
        const meetingPoint = firstTour?.itinerary?.[0]?.desc || 'Meeting point';
        const orderId = bookingResults[0]?.id
          ? `SL-${String(bookingResults[0].id).padStart(6, '0')}`
          : `SL-${Date.now().toString(36).toUpperCase()}`;

        setConfirmedBooking({
          orderId,
          customer: { name: `${firstName} ${lastName}`, email },
          email,
          phone,
          items: cartItems,
          subtotal: confirmedQuote.subtotal ?? subtotal,
          promoCode: promoApplied?.code || null,
          promoDiscount: confirmedQuote.promoDiscount ?? promoDisc,
          tax: confirmedQuote.tax ?? tax,
          total: confirmedQuote.total ?? total,
          paymentMethod: 'cash',
          status: 'Confirmed',
          meetingPoint,
        });

        cartItems.forEach((item) => removeFromCart(item.cartId));
        // B16 — Clear abandoned cart tracking on success
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('sealand_cart_started');
          localStorage.removeItem('sealand_cart_email');
        }
        setStep(4);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      toast('Failed to create booking. Please try again.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  /* ════ STEP 4 — Confirmation + QR E-Ticket ════ */
  if (step === 4 && confirmedBooking) {
    return (
      <CheckoutConfirmation
        booking={confirmedBooking}
        formatPrice={formatPrice}
        isGuest={isGuest}
      />
    );
  }

  /* ════ STEPS 1-3 ════ */
  const stepLabels = [
    { n: 1, label: 'Your Details' },
    ...(hasQ ? [{ n: 2, label: 'Tour Info' }] : []),
    { n: hasQ ? 3 : 2, label: 'Review & Pay' },
  ];
  const displayStep = Math.min(step, stepLabels.length);

  return (
    <div className={styles.page}>
      {/* Step bar */}
      <div className={styles.stepsBar}>
        {stepLabels.map((s, idx) => (
          <div key={s.n} style={{ display: 'flex', alignItems: 'center' }}>
            <div
              className={[
                styles.step,
                displayStep >= idx + 1 ? styles.stepActive : '',
                displayStep > idx + 1 ? styles.stepDone : '',
              ].join(' ')}
            >
              <div className={styles.stepCircle}>
                {displayStep > idx + 1 ? <Check size={13} strokeWidth={3} /> : idx + 1}
              </div>
              <span className={styles.stepLabel}>{s.label}</span>
            </div>
            {idx < stepLabels.length - 1 && (
              <div
                className={`${styles.stepConnector}${displayStep > idx + 1 ? ' ' + styles.stepConnectorDone : ''}`}
              />
            )}
          </div>
        ))}
      </div>

      <div className={styles.layout}>
        {/* STEP 1 — Details */}
        {step === 1 && (
          <div className="co-main">
            <div className="co-card">
              <h2 className="co-card-title">Your Details</h2>
              {isGuest && (
                <div className="co-guest-badge">
                  <ShieldCheck size={15} /> Checking out as guest — no account required
                </div>
              )}
              <div className="co-form-row">
                <div className="co-form-group">
                  <label className="co-label">
                    First Name <span className="co-required">*</span>
                  </label>
                  <input
                    className="co-input"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="John"
                  />
                </div>
                <div className="co-form-group">
                  <label className="co-label">Last Name</label>
                  <input
                    className="co-input"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Doe"
                  />
                </div>
              </div>
              <div className="co-form-row">
                <div className="co-form-group">
                  <label className="co-label">
                    Email <span className="co-required">*</span>
                  </label>
                  <input
                    className="co-input"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (typeof localStorage !== 'undefined')
                        localStorage.setItem('sealand_cart_email', e.target.value);
                    }}
                    placeholder="john@example.com"
                  />
                </div>
                <div className="co-form-group">
                  <label className="co-label">
                    Phone <span className="co-required">*</span>
                  </label>
                  <InternationalPhoneInput value={phone} onChange={setPhone} required />
                </div>
              </div>
              <button
                type="button"
                className="co-btn-primary"
                onClick={handleS1}
                disabled={!cartItems.length}
              >
                Continue <ChevronRight size={18} />
              </button>
              {isGuest && !user && (
                <p className="co-signin-hint">
                  Already have an account?{' '}
                  <a href="/profile" className="co-signin-link">
                    Sign in
                  </a>{' '}
                  to pre-fill details
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2 — Booking Questions */}
        {step === 2 && hasQ && (
          <div className="co-main">
            <div className="co-card">
              <h2 className="co-card-title">Tour Information</h2>
              <p className="co-card-sub">A few details to prepare your experience</p>
              {itemsWithQ.map((item) => {
                const qs = getItemQuestions(item);
                const key = String(item.cartId);
                return (
                  <div key={key} className="co-bq-block">
                    <p className="co-bq-tour">{item.title}</p>
                    {qs.map((q: string) => {
                      if (q === PICKUP_HOTEL_ADDRESS_QUESTION && item.option?.pickupGeofence) {
                        return (
                          <PickupLocationPicker
                            key={q}
                            geofence={item.option.pickupGeofence}
                            address={questionAnswers[key]?.[q] || ''}
                            point={getPickupCoordinateAnswers(questionAnswers[key])}
                            onAddressChange={(value) =>
                              setQuestionAnswers((prev) => ({
                                ...prev,
                                [key]: { ...(prev[key] || {}), [q]: value },
                              }))
                            }
                            onPointChange={(point) =>
                              setQuestionAnswers((prev) => ({
                                ...prev,
                                [key]: {
                                  ...(prev[key] || {}),
                                  [PICKUP_LATITUDE_ANSWER]: String(point.lat),
                                  [PICKUP_LONGITUDE_ANSWER]: String(point.lng),
                                },
                              }))
                            }
                          />
                        );
                      }

                      return (
                        <div key={q} className="co-form-group co-form-group--full">
                          <label className="co-label">
                            {q} <span className="co-required">*</span>
                          </label>
                          <input
                            className="co-input"
                            type="text"
                            value={questionAnswers[key]?.[q] || ''}
                            onChange={(e) =>
                              setQuestionAnswers((prev) => ({
                                ...prev,
                                [key]: { ...(prev[key] || {}), [q]: e.target.value },
                              }))
                            }
                            placeholder="Your answer..."
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              <button type="button" className="co-btn-primary" onClick={handleS2}>
                Continue <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 — Review & Pay */}
        {step === 3 && (
          <div className="co-main">
            <div className="co-card">
              <div className="co-card-title-row">
                <h2 className="co-card-title">Booking Details</h2>
                <button className="co-edit-btn" onClick={() => setStep(1)}>
                  Edit
                </button>
              </div>
              <div className="co-recap-grid">
                <div className="co-recap-item">
                  <span className="co-recap-label">Name</span>
                  <span className="co-recap-value">
                    {firstName} {lastName}
                  </span>
                </div>
                <div className="co-recap-item">
                  <span className="co-recap-label">Email</span>
                  <span className="co-recap-value">{email}</span>
                </div>
                <div className="co-recap-item">
                  <span className="co-recap-label">Phone</span>
                  <span className="co-recap-value">{phone}</span>
                </div>
              </div>
            </div>

            <div className="co-card">
              <h2 className="co-card-title">Payment Method</h2>
              {/* Express pay buttons */}
              <div className="co-express-pay">
                <button
                  type="button"
                  className={`co-express-btn co-express-btn--apple${paymentMethod === 'apple_pay' ? 'co-express-btn--selected' : ''}`}
                  onClick={() => setPaymentMethod('apple_pay')}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
                  </svg>
                  Pay
                </button>
                <button
                  type="button"
                  className={`co-express-btn co-express-btn--google${paymentMethod === 'google_pay' ? 'co-express-btn--selected' : ''}`}
                  onClick={() => setPaymentMethod('google_pay')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Pay
                </button>
                <div className="co-express-divider">
                  <span>or pay with</span>
                </div>
              </div>

              <div className="co-payment-options">
                <label
                  className={`co-payment-opt${paymentMethod === 'iyzico' || paymentMethod === 'card' ? 'active' : ''}`}
                >
                  <input
                    type="radio"
                    name="pay"
                    value="iyzico"
                    checked={paymentMethod === 'iyzico' || paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('iyzico')}
                  />
                  <CreditCard size={19} />
                  <span>Credit / Debit Card</span>
                </label>
                <label className={`co-payment-opt${paymentMethod === 'cash' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="pay"
                    value="cash"
                    checked={paymentMethod === 'cash'}
                    onChange={() => setPaymentMethod('cash')}
                  />
                  <Banknote size={19} />
                  <span>Pay at Location</span>
                </label>
              </div>

              {(paymentMethod === 'iyzico' || paymentMethod === 'card') && (
                <div
                  style={{
                    background: '#f8fafc',
                    borderRadius: 12,
                    padding: '1rem',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <ShieldCheck size={20} style={{ color: '#16a34a', flexShrink: 0 }} />
                  <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                    Your payment will be securely processed by iyzico. Card details are never stored
                    on our servers.
                  </p>
                </div>
              )}
              {(paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') && (
                <div className="co-express-note">
                  One-tap payment — you will confirm in{' '}
                  {paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'}.
                </div>
              )}
              {paymentMethod === 'cash' && (
                <p className="co-payment-note">
                  Payment collected at meeting point. Confirmation sent immediately.
                </p>
              )}
            </div>

            {/* T&C */}
            <label className="co-terms-label">
              <div
                className={`co-terms-checkbox${agreedToTerms ? 'checked' : ''}`}
                onClick={() => {
                  if (!agreedToTerms) setTermsOpen(true);
                  else setAgreedToTerms(false);
                }}
                role="checkbox"
                aria-checked={agreedToTerms}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    if (!agreedToTerms) setTermsOpen(true);
                    else setAgreedToTerms(false);
                  }
                }}
              >
                {agreedToTerms && (
                  <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                    <path
                      d="M1 4L4 7.5L10 1"
                      stroke="white"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
              <span className="co-terms-text">
                I agree to the{' '}
                <button
                  type="button"
                  className="co-terms-link"
                  onClick={(e) => {
                    e.preventDefault();
                    setTermsOpen(true);
                  }}
                >
                  Terms and Conditions
                </button>
                . <span className="co-required">*</span>
              </span>
            </label>

            <button
              type="button"
              className="co-btn-primary co-btn-submit"
              disabled={processing || !cartItems.length || !agreedToTerms}
              onClick={handleSubmit}
            >
              <ShieldCheck size={18} />
              {processing ? 'Processing...' : `Complete Booking · ${formatPrice(total)}`}
            </button>
            <p className="co-secure-note">
              <ShieldCheck size={13} /> Secured · No hidden fees
            </p>
          </div>
        )}

        <aside>
          <OrderSummary
            cartItems={cartItems}
            formatPrice={formatPrice}
            subtotal={subtotal}
            promoDisc={promoDisc}
            tax={tax}
            total={total}
            promoCode={promoCode}
            promoError={promoError}
            promoLoading={promoLoading}
            promoApplied={promoApplied}
            cartExpiresAt={cartExpiresAt}
            step={step}
            onPromoCodeChange={(v) => {
              setPromoCode(v);
              setPromoError('');
            }}
            onApplyPromo={applyPromo}
            onClearPromo={() => {
              setPromoApplied(null);
              setPromoCode('');
            }}
            onRemoveItem={(id) => removeFromCart(id)}
          />
        </aside>
      </div>

      {/* Iyzico Form */}
      {iyzicoFormHtml && (
        <div style={{ maxWidth: 800, margin: '2rem auto', padding: '0 2rem' }}>
          <div
            style={{
              background: 'white',
              borderRadius: 24,
              padding: '2rem',
              border: '1px solid #eef2f6',
              boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            }}
          >
            <h2
              style={{
                fontSize: '1.2rem',
                fontWeight: 700,
                marginBottom: '1.5rem',
                color: 'var(--secondary)',
                textAlign: 'center',
              }}
            >
              Secure Payment
            </h2>
            <div ref={iyzicoFormRef} id="iyzipay-checkout-form" />
          </div>
        </div>
      )}

      {/* T&C Modal */}
      <TermsAndConditionsModal
        isOpen={termsOpen}
        onClose={() => setTermsOpen(false)}
        onAgree={() => setAgreedToTerms(true)}
      />
    </div>
  );
}
