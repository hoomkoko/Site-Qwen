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

  const total = cart.reduce((sum: number, item: any) => sum + (item.total || 0), 0);

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.3)',
          zIndex: 10000,
        }}
        onClick={onClose}
      />
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: '420px',
          maxWidth: '100vw',
          height: '100vh',
          background: 'white',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.15)',
          zIndex: 10001,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '2rem',
            borderBottom: '1px solid #eee',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h2 style={{ fontFamily: 'var(--font-heading)' }}>{t('my_cart')}</h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X size={24} />
          </button>
        </div>
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '4rem' }}>
              {t('empty_cart')}
            </p>
          ) : (
            cart.map((item: any) => (
              <div
                key={item.cartId}
                className="cart-item"
                style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}
              >
                <Image
                  src={item.image || '/images/1.jpg'}
                  alt={item.title || 'Tour'}
                  width={80}
                  height={80}
                  style={{ borderRadius: '15px', objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '0.95rem', marginBottom: '0.2rem' }}>{item.title}</h4>
                  <p style={{ fontSize: '0.8rem', color: '#666' }}>
                    {item.date} • {item.adultCount} {t('adults_plural')}
                  </p>
                  <strong style={{ color: 'var(--primary)' }}>{formatPrice(item.total)}</strong>
                </div>
                <button
                  onClick={() => removeFromCart(item.cartId)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && (
          <div style={{ padding: '2rem', borderTop: '1px solid #eee', background: '#f8f9fa' }}>
            <div
              style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}
            >
              <span>{t('total_amount')}:</span>
              <strong style={{ fontSize: '1.5rem', color: 'var(--secondary)' }}>
                {formatPrice(total)}
              </strong>
            </div>
            <Link
              href="/checkout"
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '1.2rem',
                textDecoration: 'none',
                display: 'block',
                textAlign: 'center',
              }}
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
