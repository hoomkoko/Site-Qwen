'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import { toursApi, type ApiTour } from '@/lib/api-client';
import type { CheckoutCartItem } from '@/lib/checkout';
import {
  Trash2,
  Clock,
  ShieldCheck,
  CircleCheck,
  MessageCircle,
  Pencil,
  ShoppingCart,
  Tag,
  ChevronRight,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import CartTimer from '@/components/common/CartTimer';
import styles from './cart.module.css';

const PROMO_CODES = [
  { code: 'SEALAND10', type: 'percent' as const, value: 10 },
  { code: 'WELCOME15', type: 'percent' as const, value: 15 },
  { code: 'SAVE20', type: 'fixed' as const, value: 20 },
];

export default function CartPage() {
  const router = useRouter();
  const { cart, removeFromCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    type: 'percent' | 'fixed';
    value: number;
  } | null>(null);
  const [recommended, setRecommended] = useState<ApiTour[]>([]);

  const cartItems = cart;
  const subtotal = cartItems.reduce(
    (sum: number, item: CheckoutCartItem) => sum + (item.total || item.price || 0),
    0
  );
  const discount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.type === 'percent') return (subtotal * appliedPromo.value) / 100;
    return Math.min(subtotal, appliedPromo.value);
  }, [appliedPromo, subtotal]);
  const totalAfterDiscount = Math.max(0, subtotal - discount);

  /* Group items by date */
  const grouped = useMemo(() => {
    const map: Record<string, CheckoutCartItem[]> = {};
    cartItems.forEach((item: CheckoutCartItem) => {
      const key = item.date || 'No date';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    return map;
  }, [cartItems]);

  /* Format date label — e.g. "Tuesday, April 21" */
  const formatDateLabel = (dateStr: string) => {
    try {
      return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  useEffect(() => {
    toursApi
      .list({ limit: '12' })
      .then((res) => {
        const tours = res?.tours || [];
        const inCart = new Set(cartItems.map((item) => item.tourId || item.id));
        const list = tours.filter((tour) => !inCart.has(tour.id)).slice(0, 4);
        setRecommended(list);
      })
      .catch(() => setRecommended([]));
  }, [cartItems]);

  const applyPromo = () => {
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      setPromoError(t('enter_promo_code') || 'Enter a promo code.');
      return;
    }

    const found = PROMO_CODES.find((p) => p.code === normalized);
    if (!found) {
      setPromoError(t('invalid_promo') || 'Invalid promo code.');
      return;
    }

    setPromoError('');
    setAppliedPromo(found);
  };

  const clearPromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  };

  const cartCountLabel = `${cartItems.length} item${cartItems.length !== 1 ? 's' : ''}`;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        {/* Cart Header */}
        <section className={styles.header}>
          <p className={styles.eyebrow}>{t('cart_title_eyebrow') || 'Ready to book?'}</p>
          <h1 className={styles.title}>{t('shopping_cart') || 'Shopping cart'}</h1>
          <p className={styles.subtitle}>
            {t('cart_subtitle') ||
              'Review your selected experiences, confirm details, and secure your spots.'}
          </p>
        </section>

        <div className={styles.layout}>
          <main className={styles.main}>
            {/* Selected Experiences */}
            <section className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h2>{t('selected_experiences') || 'Selected experiences'}</h2>
                <span className={styles.sectionMeta}>{cartCountLabel}</span>
              </div>

              {cartItems.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>
                    <ShoppingCart size={34} />
                  </div>
                  <h3>{t('cart_empty') || 'Your cart is empty'}</h3>
                  <p>{t('cart_empty_copy') || 'Looks like you have not added any tours yet.'}</p>
                  <Link href="/tours" className={styles.primaryBtn}>
                    {t('browse_tours') || 'Browse tours'}
                  </Link>
                </div>
              ) : (
                Object.entries(grouped).map(([date, items]) => (
                  <div key={date} className={styles.group}>
                    <p className={styles.groupDate}>{formatDateLabel(date)}</p>
                    {items.map((item) => {
                      const adults = item.adultCount ?? 0;
                      const children = item.childCount ?? 0;
                      const infants = item.infantCount ?? 0;
                      const guests = [
                        adults > 0 && `${adults} adult${adults !== 1 ? 's' : ''}`,
                        children > 0 && `${children} child${children !== 1 ? 'ren' : ''}`,
                        infants > 0 && `${infants} infant${infants !== 1 ? 's' : ''}`,
                      ]
                        .filter(Boolean)
                        .join(' | ');
                      const cancellationLabel = item.option?.cancellationHrs
                        ? `Free cancellation until ${item.option.cancellationHrs}h before start`
                        : null;

                      return (
                        <article key={item.cartId || item.id} className={styles.itemCard}>
                          <div className={styles.itemImage}>
                            {item.image && (
                              <Image
                                src={item.image}
                                alt={item.title || ''}
                                fill
                                style={{ objectFit: 'cover' }}
                              />
                            )}
                          </div>

                          <div className={styles.itemBody}>
                            <h3 className={styles.itemTitle}>{item.title}</h3>
                            {item.option?.label && (
                              <div className={styles.itemBadge}>{item.option.label}</div>
                            )}

                            <div className={styles.metaList}>
                              <div className={styles.metaRow}>
                                <Clock size={14} />
                                <span>{formatDateLabel(item.date)}</span>
                              </div>
                              {guests && (
                                <div className={styles.metaRow}>
                                  <Sparkles size={14} />
                                  <span>{guests}</span>
                                </div>
                              )}
                              {item.option?.scheduleSummary && (
                                <div className={styles.metaRow}>
                                  <Clock size={14} />
                                  <span>{item.option.scheduleSummary}</span>
                                </div>
                              )}
                              {item.option?.logisticsSummary && (
                                <div className={styles.metaRow}>
                                  <Sparkles size={14} />
                                  <span>{item.option.logisticsSummary}</span>
                                </div>
                              )}
                              {cancellationLabel && (
                                <div className={`${styles.metaRow} ${styles.metaGreen}`}>
                                  <CircleCheck size={14} />
                                  <span>{cancellationLabel}</span>
                                </div>
                              )}
                            </div>

                            <div className={styles.itemFooter}>
                              <div className={styles.actions}>
                                <Link
                                  href={`/tours/${item.slug || item.tourId}`}
                                  className={styles.actionBtn}
                                >
                                  <Pencil size={13} /> {t('edit') || 'Edit'}
                                </Link>
                                <button
                                  className={`${styles.actionBtn} ${styles.deleteBtn}`}
                                  onClick={() => removeFromCart(item.cartId || item.id)}
                                  aria-label={`Remove ${item.title}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                              <span className={styles.itemPrice}>
                                {formatPrice(item.total || item.price || 0)}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ))
              )}
            </section>

            {/* Booking Details */}
            {cartItems.length > 0 && (
              <section className={styles.sectionCard}>
                <div className={styles.sectionHeader}>
                  <h2>{t('booking_details') || 'Booking details'}</h2>
                </div>
                <div className={styles.detailGrid}>
                  {cartItems.map((item) => {
                    const adults = item.adultCount ?? 0;
                    const children = item.childCount ?? 0;
                    const infants = item.infantCount ?? 0;
                    const cancellationLabel = item.option?.cancellationHrs
                      ? `Free cancellation until ${item.option.cancellationHrs}h before start`
                      : null;
                    return (
                      <div key={`details-${item.cartId || item.id}`} className={styles.detailCard}>
                        <p className={styles.detailTitle}>{item.title}</p>
                        <p>
                          <strong>{t('date') || 'Date'}:</strong> {formatDateLabel(item.date)}
                        </p>
                        {item.time && (
                          <p>
                            <strong>{t('time') || 'Time'}:</strong> {item.time}
                          </p>
                        )}
                        {item.language && (
                          <p>
                            <strong>{t('language') || 'Language'}:</strong> {item.language}
                          </p>
                        )}
                        {adults + children + infants > 0 && (
                          <p>
                            <strong>{t('guests') || 'Guests'}:</strong> {adults || 0} /{' '}
                            {children || 0} / {infants || 0}
                          </p>
                        )}
                        {item.option?.scheduleSummary && (
                          <p>
                            <strong>Schedule:</strong> {item.option.scheduleSummary}
                          </p>
                        )}
                        {item.option?.logisticsSummary && (
                          <p>
                            <strong>Meeting:</strong> {item.option.logisticsSummary}
                          </p>
                        )}
                        {item.option?.capacitySummary && (
                          <p>
                            <strong>Capacity:</strong> {item.option.capacitySummary}
                          </p>
                        )}
                        {cancellationLabel && (
                          <p>
                            <strong>Cancellation:</strong> {cancellationLabel}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Hold Notice */}
            {cartItems.length > 0 && (
              <section className={styles.sectionCard}>
                <div className={styles.sectionHeader}>
                  <h2>{t('hold_notice') || 'Hold notice'}</h2>
                </div>
                <CartTimer itemCount={cartItems.length} />
              </section>
            )}

            {/* Promo Code */}
            {cartItems.length > 0 && (
              <section className={styles.sectionCard}>
                <div className={styles.sectionHeader}>
                  <h2>{t('promo_code') || 'Promo code'}</h2>
                </div>
                {appliedPromo ? (
                  <div className={styles.promoApplied}>
                    <div>
                      <p>
                        <strong>{appliedPromo.code}</strong> {t('promo_applied') || 'applied'}
                      </p>
                      <p className={styles.promoSub}>
                        {appliedPromo.type === 'percent'
                          ? `${appliedPromo.value}% ${t('discount') || 'discount'}`
                          : `${formatPrice(appliedPromo.value)} ${t('discount') || 'discount'}`}
                      </p>
                    </div>
                    <button className={styles.secondaryBtn} onClick={clearPromo}>
                      {t('remove') || 'Remove'}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={styles.promoRow}>
                      <div className={styles.promoInputWrap}>
                        <Tag size={14} />
                        <input
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value);
                            setPromoError('');
                          }}
                          placeholder={t('enter_promo_code') || 'Enter promo code'}
                          className={styles.promoInput}
                        />
                      </div>
                      <button className={styles.primaryBtn} onClick={applyPromo}>
                        {t('apply') || 'Apply'}
                      </button>
                    </div>
                    {promoError && (
                      <p className={styles.errorRow}>
                        <AlertCircle size={14} /> {promoError}
                      </p>
                    )}
                  </>
                )}
              </section>
            )}
          </main>

          {/* Order Summary + Continue to Checkout */}
          {cartItems.length > 0 && (
            <aside className={styles.sidebar}>
              <section className={styles.summaryCard}>
                <h2>{t('order_summary') || 'Order summary'}</h2>
                <div className={styles.summaryRows}>
                  <div className={styles.summaryRow}>
                    <span>{t('subtotal') || 'Subtotal'}</span>
                    <strong>{formatPrice(subtotal)}</strong>
                  </div>
                  <div className={styles.summaryRow}>
                    <span>{t('discount') || 'Discount'}</span>
                    <strong>{discount > 0 ? `-${formatPrice(discount)}` : formatPrice(0)}</strong>
                  </div>
                  <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                    <span>{t('total') || 'Total'}</span>
                    <strong>{formatPrice(totalAfterDiscount)}</strong>
                  </div>
                </div>
                <p className={styles.summaryNote}>
                  {t('taxes_included') || 'All taxes and fees included'}
                </p>
                <button className={styles.checkoutBtn} onClick={() => router.push('/checkout')}>
                  {t('go_to_checkout') || 'Continue to checkout'} <ChevronRight size={16} />
                </button>
                <div className={styles.trustList}>
                  <div className={styles.trustItem}>
                    <ShieldCheck size={15} /> {t('secure_payment') || 'Secure payment'}
                  </div>
                  {cartItems.some((item) => item.option?.cancellationHrs) && (
                    <div className={styles.trustItem}>
                      <CircleCheck size={15} /> Option cancellation policies preserved
                    </div>
                  )}
                  <div className={styles.trustItem}>
                    <MessageCircle size={15} /> {t('support_24_7') || '24/7 support'}
                  </div>
                </div>
              </section>
            </aside>
          )}
        </div>

        {/* Recommended Add-ons / Similar */}
        {cartItems.length > 0 && recommended.length > 0 && (
          <section className={styles.recommended}>
            <div className={styles.sectionHeader}>
              <h2>{t('recommended_addons') || 'Recommended add-ons'}</h2>
              <span className={styles.sectionMeta}>
                {t('complete_your_day') || 'Complete your day'}
              </span>
            </div>
            <div className={styles.recoGrid}>
              {recommended.map((tour) => (
                <Link
                  key={tour.id}
                  href={`/tours/${tour.slug || tour.id}`}
                  className={styles.recoCard}
                >
                  <div className={styles.recoImage}>
                    <Image
                      src={tour.mainImage || tour.image || '/images/placeholder.jpg'}
                      alt={tour.title || ''}
                      fill
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                  <div className={styles.recoBody}>
                    <p className={styles.recoTitle}>{tour.title}</p>
                    <p className={styles.recoMeta}>
                      {tour.durationText || tour.duration || t('flexible_time') || 'Flexible'}
                    </p>
                    <p className={styles.recoPrice}>
                      {formatPrice(tour.adultPrice || tour.price || 0)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
