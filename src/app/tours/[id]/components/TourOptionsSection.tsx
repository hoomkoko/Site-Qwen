'use client';
import { useState } from 'react';
import { ChevronUp, ChevronDown, MapPin, Languages, Clock, Check, CreditCard } from 'lucide-react';

interface TourOption { id: string; title: string; description?: string; price: number;
  originalPrice?: number; discountPct?: number; isPopular: boolean; greetingLang?: string;
  meetingPoint?: string; cancellationHrs?: number; reserveNowPay: boolean; }

interface Props {
  options: TourOption[];
  selectedDate: string;
  selectedTime: string;
  formatPrice: (n: number) => string;
  onSelectOption: (id: string) => void;
  onContinue: (id: string) => void;
}

export function TourOptionsSection({ options, selectedDate, selectedTime, formatPrice, onSelectOption, onContinue }: Props) {
  const [expandedId, setExpandedId] = useState<string>(options.find(o => o.isPopular)?.id || options[0]?.id || '');

  if (!options.length) return null;

  return (
    <section className="mb-12 scroll-mt-24" id="options">
      <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '1.5rem' }}>
        Choose from {options.length} available option{options.length !== 1 ? 's' : ''}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {options.map(opt => {
          const isExpanded = expandedId === opt.id;
          return (
            <div key={opt.id} onClick={() => { setExpandedId(opt.id); onSelectOption(opt.id); }}
              style={{ border: isExpanded ? '2px solid var(--color-primary)' : '1px solid #e2e8f0',
                borderRadius: '1rem', padding: '1.5rem', background: '#fff',
                boxShadow: isExpanded ? 'var(--shadow-sm)' : 'none',
                position: 'relative', overflow: 'hidden', cursor: 'pointer' }}>
              {opt.isPopular && (
                <span style={{ position: 'absolute', top: 0, right: 0, padding: '0.25rem 1rem',
                  background: 'var(--color-primary)', color: '#fff', fontSize: '0.625rem',
                  fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em',
                  borderBottomLeftRadius: '0.75rem' }}>Popular</span>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: isExpanded ? '0.5rem' : 0 }}>
                <h3 style={{ fontSize: isExpanded ? '1.25rem' : '1.125rem', fontWeight: 700,
                  color: '#0f172a', paddingRight: '2rem' }}>{opt.title}</h3>
                {!isExpanded && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
                    <span style={{ fontWeight: 700, color: '#475569' }}>{formatPrice(opt.price)}</span>
                    <ChevronDown size={20} color="#94a3b8" />
                  </div>
                )}
                {isExpanded && <ChevronUp size={20} color="var(--color-primary)" />}
              </div>
              {isExpanded && (
                <>
                  {opt.description && (
                    <p style={{ fontSize: '0.875rem', color: '#475569', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                      {opt.description.slice(0, 200)}...
                      <a href="#" style={{ color: 'var(--color-primary)', fontWeight: 700, marginLeft: '0.25rem' }}>Read more</a>
                    </p>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
                    {opt.greetingLang && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem', color: '#334155' }}>
                        <Languages size={20} color="#64748b" />
                        <span>Host or greeter: {opt.greetingLang}</span>
                      </div>
                    )}
                    {opt.meetingPoint && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', fontSize: '0.875rem', color: '#334155' }}>
                        <MapPin size={20} color="#64748b" style={{ flexShrink: 0, marginTop: 2 }} />
                        <p style={{ textDecoration: 'underline', textDecorationStyle: 'dotted' }}>{opt.meetingPoint}</p>
                      </div>
                    )}
                    {selectedDate && (
                      <div style={{ paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                        <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0f172a', marginBottom: '0.25rem' }}>Starting time</p>
                        <p style={{ fontSize: '0.875rem', color: '#475569' }}>{new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                        {selectedTime && <p style={{ fontSize: '1.125rem', fontWeight: 900, color: '#0f172a' }}>{selectedTime}</p>}
                      </div>
                    )}
                    <div style={{ paddingTop: '1rem', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {opt.cancellationHrs && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem', color: '#334155' }}>
                          <Check size={20} color="#64748b" />
                          <span>Cancel before {opt.cancellationHrs}h prior for a full refund</span>
                        </div>
                      )}
                      {opt.reserveNowPay && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem', color: '#334155' }}>
                          <CreditCard size={20} color="#64748b" />
                          <span>You can reserve now &amp; pay later. <a href="#" style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>Learn more</a></span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '1.5rem', fontWeight: 900, color: '#b91c1c' }}>{formatPrice(opt.price)}</span>
                        {opt.originalPrice && <span style={{ fontSize: '0.875rem', color: '#94a3b8', textDecoration: 'line-through' }}>{formatPrice(opt.originalPrice)}</span>}
                        {opt.discountPct && <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#dc2626' }}>-{opt.discountPct}%</span>}
                      </div>
                      <p style={{ fontSize: '0.75rem', color: '#64748b' }}>1 Adult × {formatPrice(opt.price)}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); onContinue(opt.id); }}
                      style={{ padding: '0.875rem 3rem', background: 'var(--color-primary)', color: '#fff',
                        fontWeight: 900, borderRadius: '9999px', border: 'none', cursor: 'pointer',
                        boxShadow: '0 8px 24px rgba(0,102,135,0.2)', transition: 'background 150ms ease' }}>
                      Continue
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
