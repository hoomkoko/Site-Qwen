'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useI18n } from '@/context/I18nContext';
import {
  Trash2, Clock, ShieldCheck, CircleCheck,
  MessageCircle, Pencil, ShoppingCart,
} from 'lucide-react';

export default function CartPage() {
  const router = useRouter();
  const { cart, removeFromCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useI18n();

  const cartItems = cart || [];
  const subtotal = cartItems.reduce((s: number, item: any) => s + (item.total || item.price || 0), 0);

  /* Group items by date */
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    cartItems.forEach((item: any) => {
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
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      });
    } catch { return dateStr; }
  };

  /* Cart hold: 30 min from first item added */
  const holdMins = 30;

  return (
    <div className="cart-page">
      <div className="cart-page-inner">

        {/* Left column */}
        <div className="cart-main">
          <h1 className="cart-heading">{t('shopping_cart') || 'Shopping cart'}</h1>

          {/* Hold timer banner */}
          {cartItems.length > 0 && (
            <div className="cart-hold-banner">
              <Clock size={15} />
              <span>We&apos;ll hold your spot for <strong>{holdMins}:00 minutes.</strong></span>
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="cart-empty">
              <ShoppingCart size={48} strokeWidth={1.5} />
              <h2>{t('cart_empty') || 'Your cart is empty'}</h2>
              <p>Looks like you haven&apos;t added any tours yet.</p>
              <Link href="/tours" className="cart-empty-btn">{t('browse_tours') || 'Browse Tours'}</Link>
            </div>
          ) : (
            Object.entries(grouped).map(([date, items]) => (
              <div key={date} className="cart-date-group">
                <p className="cart-date-label">{formatDateLabel(date)}</p>

                {items.map((item: any) => {
                  const guestSummary = [
                    item.adultCount > 0 && `${item.adultCount} adult${item.adultCount !== 1 ? 's' : ''}`,
                    item.childCount > 0 && `${item.childCount} child${item.childCount !== 1 ? 'ren' : ''}`,
                  ].filter(Boolean).join(' · ');

                  return (
                    <div key={item.cartId || item.id} className="cart-item-card">
                      {/* Image */}
                      <div className="cart-item-img">
                        {item.image && (
                          <Image src={item.image} alt={item.title || ''} fill style={{ objectFit: 'cover' }} />
                        )}
                      </div>

                      {/* Details */}
                      <div className="cart-item-body">
                        <h3 className="cart-item-title">{item.title}</h3>

                        {/* Option badge */}
                        {item.option?.label && (
                          <div className="cart-item-badge">{item.option.label}</div>
                        )}

                        {/* Meta rows */}
                        <div className="cart-item-meta">
                          <div className="cart-meta-row">
                            <Clock size={14} />
                            <span>{formatDateLabel(item.date)}</span>
                          </div>
                          {guestSummary && (
                            <div className="cart-meta-row">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                              <span>{guestSummary}</span>
                            </div>
                          )}
                          <div className="cart-meta-row cart-meta-row--green">
                            <CircleCheck size={14} />
                            <span>{t('free_cancellation') || 'Free cancellation'}</span>
                          </div>
                        </div>

                        {/* Footer: actions + price */}
                        <div className="cart-item-footer">
                          <div className="cart-item-actions">
                            <Link
                              href={`/tours/${item.slug || item.tourId}`}
                              className="cart-action-btn"
                            >
                              <Pencil size={13} /> {t('edit') || 'Edit'}
                            </Link>
                            <button
                              className="cart-action-btn cart-action-btn--delete"
                              onClick={() => removeFromCart(item.cartId || item.id)}
                              aria-label={`Remove ${item.title}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <span className="cart-item-price">{formatPrice(item.total || item.price || 0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}

          {/* Total row */}
          {cartItems.length > 0 && (
            <div className="cart-total-row">
              <span>{t('total') || 'Total'} {formatPrice(subtotal)}</span>
              <span className="cart-total-note">{t('taxes_included') || 'All taxes and fees included'}</span>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        {cartItems.length > 0 && (
          <aside className="cart-sidebar">
            {/* Subtotal card */}
            <div className="cart-sidebar-card">
              <div className="cart-sidebar-subtotal">
                <span>Subtotal ({cartItems.length} item{cartItems.length !== 1 ? 's' : ''})</span>
                <div>
                  <strong className="cart-sidebar-amount">{formatPrice(subtotal)}</strong>
                  <p className="cart-sidebar-tax">{t('taxes_included') || 'All taxes and fees included'}</p>
                </div>
              </div>

              <button
                className="cart-checkout-btn"
                onClick={() => router.push('/checkout')}
              >
                {t('go_to_checkout') || 'Go to checkout'}
              </button>

              {/* Payment icons */}
              <div className="cart-payment-icons">
                <svg width="38" height="24" viewBox="0 0 38 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="38" height="24" rx="4" fill="#f0f0f0"/>
                  <circle cx="15" cy="12" r="7" fill="#EB001B"/>
                  <circle cx="23" cy="12" r="7" fill="#F79E1B"/>
                  <path d="M19 6.8a7 7 0 0 1 0 10.4A7 7 0 0 1 19 6.8z" fill="#FF5F00"/>
                </svg>
                <svg width="38" height="24" viewBox="0 0 38 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="38" height="24" rx="4" fill="#1A1F71"/>
                  <text x="7" y="16" fontFamily="Arial" fontWeight="bold" fontSize="11" fill="white" letterSpacing="1">VISA</text>
                </svg>
                <svg width="50" height="24" viewBox="0 0 50 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="50" height="24" rx="4" fill="#f0f0f0"/>
                  <text x="6" y="16" fontFamily="Arial" fontWeight="600" fontSize="9" fill="#3c4043">Google</text>
                  <text x="30" y="16" fontFamily="Arial" fontWeight="600" fontSize="9" fill="#3c4043">Pay</text>
                </svg>
              </div>

              {/* Trust signals */}
              <div className="cart-sidebar-trust">
                <div className="cart-trust-item">
                  <CircleCheck size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
                  <div>
                    <p className="cart-trust-title">{t('pay_nothing_today') || 'Pay nothing today'}</p>
                    <p className="cart-trust-sub">{t('book_pay_later') || 'Book now and pay later'}</p>
                  </div>
                </div>
                <div className="cart-trust-item">
                  <CircleCheck size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
                  <div>
                    <p className="cart-trust-title">{t('free_cancellation') || 'Free cancellation'}</p>
                    <p className="cart-trust-sub">{t('cancel_24h') || 'Up to 24 hours before'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Why book with us */}
            <div className="cart-sidebar-card cart-why-card">
              <h3 className="cart-why-title">{t('why_book_with_us') || 'Why book with us?'}</h3>
              <div className="cart-why-list">
                <div className="cart-why-item">
                  <ShieldCheck size={16} />
                  <span>{t('secure_payment') || 'Secure payment'}</span>
                </div>
                <div className="cart-why-item">
                  <CircleCheck size={16} />
                  <span>{t('no_hidden_costs') || 'No hidden costs'}</span>
                </div>
                <div className="cart-why-item">
                  <MessageCircle size={16} />
                  <span>{t('whatsapp_support') || 'WhatsApp support'}</span>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
