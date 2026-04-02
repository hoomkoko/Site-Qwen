'use client';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Languages, Minus, Plus, Users } from 'lucide-react';
import { DatePicker } from './DatePicker';
import type { BookingCounts } from '../hooks/useBookingState';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ==== TRAVELER COUNTER ==== */
interface TravelerCounterProps {
  counts: BookingCounts;
  pricingType?: string;
  isOpen: boolean;
  pillRef: React.RefObject<HTMLButtonElement | null>;
  popupPos: React.CSSProperties;
  onToggle: (v: boolean) => void;
  onUpdate: (type: string, inc: boolean) => void;
  t: (key: string) => string;
}

import React from 'react';

export function TravelerCounter({ counts, pricingType, isOpen, pillRef, popupPos, onToggle, onUpdate, t }: TravelerCounterProps) {
  void t;
  const label = pricingType === 'PER_HOUR'
    ? `${counts.hours} hour${counts.hours !== 1 ? 's' : ''}`
    : `Adult x ${counts.adult}${counts.child > 0 ? `, Child x ${counts.child}` : ''}${counts.infant > 0 ? `, Infant x ${counts.infant}` : ''}`;

  return (
    <div className="pdp-booking__pill-area">
      <button type="button" ref={pillRef}
        className={`pdp-booking__pill${isOpen ? ' pdp-booking__pill--open' : ''}`}
        onClick={() => onToggle(!isOpen)}
        aria-expanded={isOpen}>
        <Users size={16} />
        <span className="pdp-booking__pill-text">{label}</span>
        <ChevronDown size={16} className="pdp-booking__pill-chevron" />
      </button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => onToggle(false)} aria-hidden />
          <div style={{ ...popupPos, zIndex: 100003 }}>
            <div className="pdp-booking__popup">
              {pricingType === 'PER_HOUR' ? (
                <div className="pdp-booking__counter-row">
                  <div>
                    <span className="pdp-booking__counter-label">Hours</span>
                    <span className="pdp-booking__counter-sub">Minimum 1 hour</span>
                  </div>
                  <div className="pdp-booking__counter-controls">
                    <button type="button" className="pdp-booking__counter-btn" disabled={counts.hours <= 1} onClick={() => onUpdate('hours', false)} aria-label="Decrease hours"><Minus size={13} /></button>
                    <span className="pdp-booking__counter-val">{counts.hours}</span>
                    <button type="button" className="pdp-booking__counter-btn" onClick={() => onUpdate('hours', true)} aria-label="Increase hours"><Plus size={13} /></button>
                  </div>
                </div>
              ) : (
                [
                  { type: 'adult',  label: 'Adult',  sub: 'Age 13+',  min: 1 },
                  { type: 'child',  label: 'Child',  sub: 'Age 2-12', min: 0 },
                  { type: 'infant', label: 'Infant', sub: 'Under 2',  min: 0 },
                ].map(({ type, label, sub, min }) => (
                  <div key={type} className="pdp-booking__counter-row">
                    <div>
                      <span className="pdp-booking__counter-label">{label}</span>
                      <span className="pdp-booking__counter-sub">({sub})</span>
                    </div>
                    <div className="pdp-booking__counter-controls">
                      <button type="button" className="pdp-booking__counter-btn" disabled={(counts as any)[type] <= min} onClick={() => onUpdate(type, false)} aria-label={`Decrease ${label}`}><Minus size={13} /></button>
                      <span className="pdp-booking__counter-val">{(counts as any)[type]}</span>
                      <button type="button" className="pdp-booking__counter-btn" onClick={() => onUpdate(type, true)} aria-label={`Increase ${label}`}><Plus size={13} /></button>
                    </div>
                  </div>
                ))
              )}
              <button type="button" className="pdp-booking__popup-cta" onClick={() => onToggle(false)}>Continue</button>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

/* ==== DATE SELECTOR ==== */
interface DateSelectorProps {
  bookDate: string;
  today: string;
  availableDays?: number[];
  isOpen: boolean;
  pillRef: React.RefObject<HTMLButtonElement | null>;
  popupPos: React.CSSProperties;
  onToggle: (v: boolean) => void;
  onChange: (d: string) => void;
}

export function DateSelector({ bookDate, today, availableDays, isOpen, pillRef, popupPos, onToggle, onChange }: DateSelectorProps) {
  const label = bookDate
    ? new Date(bookDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Select date';

  return (
    <div className="pdp-booking__pill-area">
      <button type="button" ref={pillRef}
        className={`pdp-booking__pill${isOpen ? ' pdp-booking__pill--open' : ''}`}
        onClick={() => onToggle(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Select booking date">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <span className="pdp-booking__pill-text">{label}</span>
        <ChevronDown size={16} className="pdp-booking__pill-chevron" />
      </button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => onToggle(false)} aria-hidden />
          <div style={{ ...popupPos, zIndex: 100003 }}>
            <div className="pdp-booking__popup">
              <DatePicker
                value={bookDate}
                min={today}
                inline
                onChange={d => { onChange(d); onToggle(false); }}
                availableDays={availableDays}
              />
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

/* ==== LANGUAGE SELECTOR ==== */
interface LanguageSelectorProps {
  selectedLang: string | null;
  availableLanguages: string[];
  isOpen: boolean;
  pillRef: React.RefObject<HTMLButtonElement | null>;
  popupPos: React.CSSProperties;
  onToggle: (v: boolean) => void;
  onChange: (lang: string) => void;
}

export function LanguageSelector({ selectedLang, availableLanguages, isOpen, pillRef, popupPos, onToggle, onChange }: LanguageSelectorProps) {
  const displayed = selectedLang || availableLanguages[0] || 'English';
  return (
    <div className="pdp-booking__pill-area">
      <button type="button" ref={pillRef}
        className={`pdp-booking__pill${isOpen ? ' pdp-booking__pill--open' : ''}`}
        onClick={() => onToggle(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Select language">
        <Languages size={16} />
        <span className="pdp-booking__pill-text">{displayed}</span>
        <ChevronDown size={16} className="pdp-booking__pill-chevron" />
      </button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 100002 }} onClick={() => onToggle(false)} aria-hidden />
          <div style={{ ...popupPos, zIndex: 100003 }}>
            <div className="pdp-booking__popup">
              {availableLanguages.map(lang => {
                const active = displayed === lang;
                return (
                  <button key={lang} type="button"
                    className={`pdp-booking__lang-option${active ? ' pdp-booking__lang-option--active' : ''}`}
                    onClick={() => { onChange(lang); onToggle(false); }}>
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
  );
}

/* ==== TIME SLOT SELECTOR ==== */
interface TimeSlotProps {
  slots: string[];
  selected: string | null;
  onSelect: (s: string) => void;
  t: (key: string) => string;
}

export function TimeSlotSelector({ slots, selected, onSelect, t }: TimeSlotProps) {
  void t;
  if (!slots.length) return null;
  return (
    <div className="pdp-booking__step-block">
      <p className="pdp-booking__step-label"><span className="pdp-booking__step-num">4</span> Select time</p>
      <div className="pdp-booking__time-grid" role="group" aria-label="Available time slots">
        {slots.map(slot => (
          <button key={slot} type="button"
            className={`pdp-booking__time-slot${selected === slot ? ' pdp-booking__time-slot--active' : ''}`}
            onClick={() => onSelect(slot)}
            aria-pressed={selected === slot}>
            {slot}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ==== ADDON SELECTOR ==== */
interface Addon { id: string; label: string; price: number; perPerson: boolean; }
interface AddonProps {
  addons: Addon[];
  selected: string[];
  onChange: React.Dispatch<React.SetStateAction<string[]>>;
  formatPrice: (n: number) => string;
}

export function AddonSelector({ addons, selected, onChange, formatPrice }: AddonProps) {
  if (!addons.length) return null;
  return (
    <div className="pdp-booking__step-block">
      <p className="pdp-booking__step-label">Optional extras</p>
      {addons.map(addon => {
        const checked = selected.includes(addon.id);
        return (
          <label key={addon.id} className="pdp-booking__addon">
            <input type="checkbox" checked={checked}
              onChange={() => onChange(prev => checked ? prev.filter(id => id !== addon.id) : [...prev, addon.id])}
              style={{ display: 'none' }}
              aria-label={addon.label}
            />
            <span className={`pdp-booking__addon-check${checked ? ' pdp-booking__addon-check--active' : ''}`}>
              {checked && <Check size={10} strokeWidth={3} color="white" />}
            </span>
            <span className="pdp-booking__addon-label">{addon.label}</span>
            <span className="pdp-booking__addon-price">+{formatPrice(addon.price)}{addon.perPerson ? '/pp' : ''}</span>
          </label>
        );
      })}
    </div>
  );
}

/* ==== BOOKING QUESTIONS ==== */
interface BookingQuestionsProps {
  questions: { question: string; required: boolean }[];
  answers: Record<string, string>;
  onChange: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function BookingQuestionsForm({ questions, answers, onChange }: BookingQuestionsProps) {
  if (!questions.length) return null;
  return (
    <div className="pdp-booking__step-block">
      <p className="pdp-booking__step-label">Required info</p>
      {questions.map(q => (
        <div key={q.question} className="pdp-booking__question">
          <label htmlFor={`bq-${q.question}`}>{q.question}{q.required ? ' *' : ''}</label>
          <input id={`bq-${q.question}`} type="text" value={answers[q.question] || ''}
            onChange={e => onChange(prev => ({ ...prev, [q.question]: e.target.value }))}
            placeholder="Your answer..."
            required={q.required}
          />
        </div>
      ))}
    </div>
  );
}

/* ==== PACKAGE OPTION SELECTOR ==== */
interface PackageOptionSelectorProps {
  options: any[];
  selectedId: number;
  onSelect: (id: number) => void;
  formatPrice: (n: number) => string;
  t: (key: string) => string;
}

export function PackageOptionSelector({ options, selectedId, onSelect, formatPrice, t }: PackageOptionSelectorProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!options.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-options__title">{uiText('choose_your_option', 'Choose your option')}</h3>
      <div className="pdp-options__list">
        {options.map((opt, idx) => {
          const active = idx === selectedId;
          return (
            <div key={idx}
              className={`pdp-options__card${active ? ' pdp-options__card--active' : ''}`}
              onClick={() => onSelect(idx)}
              role="radio" aria-checked={active} tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && onSelect(idx)}>
              <div className="pdp-options__card-head">
                <div>
                  <div className="pdp-options__card-name">{opt.label || `Option ${idx + 1}`}</div>
                  {opt.description && <div className="pdp-options__card-desc">{opt.description}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="pdp-options__card-price">{formatPrice(opt.price)}</div>
                  <div className="pdp-options__card-per">
                    {opt.pricingType === 'PER_GROUP' ? uiText('per_group', 'Per group') : uiText('per_person', 'Per person')}
                  </div>
                </div>
              </div>
              {active && opt.inclusions?.length > 0 && (
                <div className="pdp-options__card-details">
                  {opt.inclusions.map((inc: string, i: number) => (
                    <div key={i} className="pdp-options__inclusion"><Check size={14} /> {inc}</div>
                  ))}
                </div>
              )}
              {active && opt.cancellation && <div className="pdp-options__cancellation">{opt.cancellation}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
