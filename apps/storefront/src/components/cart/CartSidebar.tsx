'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function CartSidebar({ open, onClose }: CartSidebarProps) {
  const { t } = useI18n();
  const { cart, removeFromCart } = useCart();
  const { formatPrice } = useCurrency();

  if (!open) return null;

  const total = cart.reduce((sum, item) => sum + (item.total || 0), 0);

  return (
    <>
      <div className="public-drawer__scrim" onClick={onClose} />
      <div className="public-drawer public-cart-drawer">
        <div className="public-drawer__header">
          <h2 className="public-drawer__title">{t('my_cart')}</h2>
          <button className="public-drawer__close" onClick={onClose} type="button">
            <X size={24} />
          </button>
        </div>
        <div className="public-drawer__content public-cart-drawer__content">
          {cart.length === 0 ? (
            <p className="public-cart-drawer__empty">{t('empty_cart')}</p>
          ) : (
            cart.map((item) => (
              <div key={item.cartId} className="public-cart-drawer__item">
                <Image
                  src={item.image || '/images/placeholder.jpg'}
                  alt={item.title || 'Tour'}
                  width={80}
                  height={80}
                  className="public-cart-drawer__image"
                />
                <div className="public-cart-drawer__meta">
                  <h4 className="public-cart-drawer__item-title">{item.title}</h4>
                  <p className="public-cart-drawer__item-details">
                    {item.date} | {item.adultCount} {t('adults_plural')}
                  </p>
                  <strong className="public-cart-drawer__item-price">
                    {formatPrice(item.total)}
                  </strong>
                </div>
                <button
                  className="public-cart-drawer__remove"
                  onClick={() => removeFromCart(item.cartId)}
                  type="button"
                  aria-label={`Remove ${item.title || 'item'} from cart`}
                >
                  <X size={18} />
                </button>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div className="public-drawer__footer public-cart-drawer__footer">
            <div className="public-cart-drawer__total">
              <span>{t('total_amount')}:</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            <Link
              href="/checkout"
              className="btn-primary public-cart-drawer__checkout"
              onClick={onClose}
            >
              {t('checkout_now')}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
