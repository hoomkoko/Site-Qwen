'use client';

import { ShieldCheck, Trash2, Tag } from 'lucide-react';
import { CartTimer } from './CartTimer';
import styles from '../checkout.module.css';
import { CheckoutCartItem } from '@/lib/checkout';

interface OrderSummaryProps {
  cartItems: CheckoutCartItem[];
  formatPrice: (n: number) => string;
  subtotal: number;
  promoDisc: number;
  tax: number;
  total: number;
  promoCode: string;
  promoError: string;
  promoLoading: boolean;
  promoApplied: { code: string; discount: number; type: 'pct' | 'fixed' } | null;
  cartExpiresAt: number;
  step: number;
  onPromoCodeChange: (v: string) => void;
  onApplyPromo: () => void;
  onClearPromo: () => void;
  onRemoveItem: (cartId: string) => void;
}

export function OrderSummary({
  cartItems,
  formatPrice,
  subtotal,
  promoDisc,
  tax,
  total,
  promoCode,
  promoError,
  promoLoading,
  promoApplied,
  cartExpiresAt,
  step,
  onPromoCodeChange,
  onApplyPromo,
  onClearPromo,
  onRemoveItem,
}: OrderSummaryProps) {
  return (
    <div className={styles.summaryCard}>
      <h2 className={styles.summaryTitle}>Order Summary</h2>
      <CartTimer expiresAt={cartExpiresAt} />

      {!cartItems.length ? (
        <p style={{ color: '#94a3b8', fontSize: '0.88rem' }}>Your cart is empty</p>
      ) : (
        <>
          {cartItems.map((item, i) => {
            const optionDetails = [
              item.option?.scheduleSummary,
              item.option?.logisticsSummary,
              item.option?.capacitySummary,
              item.option?.cancellationHrs
                ? `Free cancellation until ${item.option.cancellationHrs}h before start`
                : null,
            ].filter(Boolean);
            return (
              <div key={`${item.id}-${i}`} className={styles.summaryItem}>
                <div className={styles.summaryItemInfo}>
                  <span className={styles.summaryItemName}>{item.title}</span>
                  <span className={styles.summaryItemPrice}>{formatPrice(item.total)}</span>
                </div>
                <p className={styles.summaryItemMeta}>
                  {item.date}
                  {item.time ? ` \u00B7 ${item.time}` : ''}
                  {' \u00B7 '}
                  {item.adultCount}A{item.childCount > 0 ? ` ${item.childCount}C` : ''}
                  {item.option ? ` \u00B7 ${item.option.label}` : ''}
                  {item.language ? ` \u00B7 ${item.language}` : ''}
                </p>
                {optionDetails.length > 0 ? (
                  <p className={styles.summaryItemMeta}>{optionDetails.join(' | ')}</p>
                ) : null}
                {step === 1 && (
                  <button
                    type="button"
                    className={styles.summaryRemoveBtn}
                    onClick={() => onRemoveItem(item.cartId || item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}

          <hr className={styles.summaryDivider} />

          {/* Promo code */}
          <div>
            <div className={styles.promoRow}>
              <Tag size={13} />
              <input
                className={styles.promoInput}
                type="text"
                value={promoCode}
                onChange={(e) => onPromoCodeChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onApplyPromo()}
                placeholder="Promo code"
              />
              <button className={styles.promoBtn} onClick={onApplyPromo} disabled={promoLoading}>
                {promoLoading ? '...' : 'Apply'}
              </button>
            </div>
            {promoError && <p className={styles.promoError}>{promoError}</p>}
            {promoApplied && (
              <p className={styles.promoOk}>
                \u2713 {promoApplied.code}:{' '}
                {promoApplied.type === 'pct'
                  ? `${promoApplied.discount}% off`
                  : `\u20AC${promoApplied.discount} off`}
                <button
                  onClick={onClearPromo}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    marginLeft: 6,
                    color: '#dc2626',
                    fontSize: '0.78rem',
                  }}
                >
                  \u2715
                </button>
              </p>
            )}
          </div>

          <hr className={styles.summaryDivider} />
          <div className={styles.summaryRows}>
            <div className={styles.summaryRow}>
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {promoApplied && (
              <div className={`${styles.summaryRow} ${styles.summaryRowDiscount}`}>
                <span>Promo ({promoApplied.code})</span>
                <span>\u2212{formatPrice(promoDisc)}</span>
              </div>
            )}
            <div className={styles.summaryRow}>
              <span>Tax (8%)</span>
              <span>{formatPrice(tax)}</span>
            </div>
          </div>
          <hr className={styles.summaryDivider} />
          <div className={styles.summaryTotalRow}>
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
        </>
      )}

      <div className={styles.summaryTrust}>
        <ShieldCheck size={13} />
        <span>Secure checkout</span>
      </div>
    </div>
  );
}
