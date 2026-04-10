'use client';

import React, { useState, useEffect } from 'react';
import { Globe, Coins, X } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useCurrency } from '@/context/CurrencyContext';

const LANGUAGES = [
  { code: 'en', label: 'English (United States)' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ru', label: 'Русский' },
  { code: 'es', label: 'Español (España)' },
  { code: 'fr', label: 'Français' },
];

const CURRENCIES = [
  { name: 'Turkish Lira', symbol: '₺', code: 'TRY' },
  { name: 'US Dollar', symbol: '$', code: 'USD' },
  { name: 'Euro', symbol: '€', code: 'EUR' },
  { name: 'British Pound', symbol: '£', code: 'GBP' },
];

type Tab = 'language' | 'currency';

interface LangCurrencyModalProps {
  open: boolean;
  onClose: () => void;
}

export function LangCurrencyModal({ open, onClose }: LangCurrencyModalProps) {
  const { lang, setLang, t } = useI18n();
  const { currency, setCurrency } = useCurrency();
  const [tab, setTab] = useState<Tab>('language');

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="lcm-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="lcm-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: '1rem',
          boxShadow: '0 25px 80px -12px rgba(0,0,0,0.25)',
          maxWidth: 760,
          width: '95%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header with tabs + close */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid #e2e8f0',
            padding: '0 1.5rem',
            gap: '0.5rem',
          }}
        >
          <button
            onClick={() => setTab('language')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '1rem 0.75rem',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: tab === 'language' ? 700 : 500,
              color: tab === 'language' ? '#2563eb' : '#64748b',
              borderBottom: tab === 'language' ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: '-1px',
              transition: 'color 0.15s',
            }}
          >
            <Globe size={16} />
            {t('language_label')}
          </button>
          <button
            onClick={() => setTab('currency')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '1rem 0.75rem',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: tab === 'currency' ? 700 : 500,
              color: tab === 'currency' ? '#2563eb' : '#64748b',
              borderBottom: tab === 'currency' ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: '-1px',
              transition: 'color 0.15s',
            }}
          >
            <Coins size={16} />
            {t('currency_label')}
          </button>
          <div style={{ flex: 1 }} />
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#94a3b8',
              padding: '0.5rem',
              borderRadius: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ overflowY: 'auto', maxHeight: '60vh', padding: '1.5rem' }}>
          {tab === 'language' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 0,
              }}
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => {
                    setLang(l.code);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 0.5rem',
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: lang === l.code ? 600 : 400,
                    color: lang === l.code ? '#2563eb' : '#334155',
                    transition: 'color 0.15s',
                    borderRadius: '0.375rem',
                  }}
                  onMouseEnter={(e) => {
                    if (lang !== l.code)
                      (e.currentTarget as HTMLButtonElement).style.color = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    if (lang !== l.code)
                      (e.currentTarget as HTMLButtonElement).style.color = '#334155';
                  }}
                >
                  <span>{l.label}</span>
                  {lang === l.code && <span style={{ color: '#2563eb', fontWeight: 700 }}>✓</span>}
                </button>
              ))}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 0,
              }}
            >
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => {
                    setCurrency(c.code);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 0.5rem',
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: currency === c.code ? 600 : 400,
                    color: currency === c.code ? '#2563eb' : '#334155',
                    transition: 'color 0.15s',
                    borderRadius: '0.375rem',
                  }}
                  onMouseEnter={(e) => {
                    if (currency !== c.code)
                      (e.currentTarget as HTMLButtonElement).style.color = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    if (currency !== c.code)
                      (e.currentTarget as HTMLButtonElement).style.color = '#334155';
                  }}
                >
                  <span>
                    {c.name} {c.symbol}
                  </span>
                  {currency === c.code && (
                    <span style={{ color: '#2563eb', fontWeight: 700 }}>✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
