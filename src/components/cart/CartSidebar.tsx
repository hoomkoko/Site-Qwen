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
      <div className="fixed inset-0 z-[10000] bg-black/30" onClick={onClose} />
      <div className="fixed top-0 right-0 z-[10001] flex h-screen w-[420px] max-w-full flex-col bg-white shadow-[-20px_0_60px_rgba(0,0,0,0.15)]">
        <div className="flex items-center justify-between border-b border-slate-200 p-8">
          <h2 style={{ fontFamily: 'var(--font-heading)' }}>{t('my_cart')}</h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X size={24} />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-8">
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '4rem' }}>
              {t('empty_cart')}
            </p>
          ) : (
            cart.map((item: any) => (
              <div key={item.cartId} className="flex items-center gap-4">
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
          <div className="border-t border-slate-200 bg-slate-50 p-8">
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
              className="bg-primary hover:bg-primary/90 block w-full rounded-full px-6 py-4 text-center font-bold text-white no-underline transition-colors"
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
