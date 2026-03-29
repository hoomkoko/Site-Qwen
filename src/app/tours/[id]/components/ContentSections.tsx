'use client';
import { Check, X, Star, MapPin, Clock, Info, Camera, Headphones } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { sanitizeHtml } from '@/lib/security';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ==== INCLUSIONS / EXCLUSIONS ==== */
interface InclusionsProps {
  inclusions: string[];
  exclusions: string[];
  t: (key: string) => string;
}

export function InclusionsExclusionsSection({ inclusions, exclusions, t }: InclusionsProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!inclusions.length && !exclusions.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Check size={22} /> {uiText('whats_included', "What's included")}</h3>
      <div className="pdp-includes__grid">
        {inclusions.length > 0 && (
          <div className="pdp-includes__col">
            <div className="pdp-includes__col-title pdp-includes__col-title--yes">{uiText('included', 'Included')}</div>
            {inclusions.map((item, i) => (
              <div key={i} className="pdp-includes__item">
                <Check size={16} className="pdp-includes__icon--yes" />
                <span>{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
        {exclusions.length > 0 && (
          <div className="pdp-includes__col">
            <div className="pdp-includes__col-title pdp-includes__col-title--no">{uiText('not_included', 'Not included')}</div>
            {exclusions.map((item, i) => (
              <div key={i} className="pdp-includes__item">
                <X size={16} className="pdp-includes__icon--no" />
                <span>{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ==== HIGHLIGHTS ==== */
interface HighlightsProps {
  highlights: string[];
  t: (key: string) => string;
}

export function HighlightsSection({ highlights, t }: HighlightsProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!highlights.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Star size={22} /> {uiText('highlights', 'Highlights')}</h3>
      <div className="pdp-highlights__list">
        {highlights.map((h, i) => (
          <div key={i} className="pdp-highlights__item">
            <div className="pdp-highlights__icon">{i + 1}</div>
            <span>{humanizeLabel(h)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ==== FULL DESCRIPTION ==== */
interface DescriptionProps {
  fullDesc: string;
  t: (key: string) => string;
}

export function FullDescriptionSection({ fullDesc, t }: DescriptionProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!fullDesc) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Info size={22} /> {uiText('full_description', 'Full description')}</h3>
      <div className="pdp-description" dangerouslySetInnerHTML={{ __html: sanitizeHtml(fullDesc) }} />
    </section>
  );
}

/* ==== IMPORTANT INFORMATION ==== */
interface ImportantGroup { title: string; items: string[] }
interface ImportantProps {
  groups: ImportantGroup[];
  flatItems?: string[];
  t: (key: string) => string;
}

export function ImportantInformationSection({ groups, flatItems = [], t }: ImportantProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!groups.length && !flatItems.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Info size={22} /> {uiText('important_info', 'Important information')}</h3>
      {groups.length > 0 ? (
        <div className="pdp-important__groups">
          {groups.map(group => (
            <div key={group.title} className="pdp-important__group">
              <div className="pdp-important__group-title">{group.title}</div>
              <ul className="pdp-important__list">
                {group.items.map((info, idx) => (
                  <li key={idx} className="pdp-important__item">
                    <div className="pdp-important__num">{idx + 1}</div>
                    <span>{humanizeLabel(info)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className="pdp-important__list">
          {flatItems.map((info, idx) => (
            <li key={idx} className="pdp-important__item">
              <div className="pdp-important__num">{idx + 1}</div>
              <span>{humanizeLabel(info)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ==== ITINERARY ==== */
interface ItineraryStep {
  title: string;
  description: string;
  duration: string;
  label: string;
  coords?: [number, number] | null;
}
interface ItineraryProps {
  steps: ItineraryStep[];
  mapRef: React.RefObject<HTMLDivElement | null>;
  itineraryRef: React.RefObject<HTMLDivElement | null>;
  t: (key: string) => string;
}

import { useEffect, useRef } from 'react';
import React from 'react';

export function ItinerarySection({ steps, mapRef, itineraryRef, t }: ItineraryProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };

  useEffect(() => {
    if (!itineraryRef.current) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.replace('pdp-itinerary__step--hidden', 'pdp-itinerary__step--visible');
        }
      });
    }, { threshold: 0.15 });
    const stepEls = itineraryRef.current.querySelectorAll('.pdp-itinerary__step--hidden');
    stepEls.forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [itineraryRef, steps]);

  if (!steps.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><MapPin size={22} /> {uiText('itinerary', "What you'll do")}</h3>
      <div className="pdp-itinerary__layout">
        <div className="pdp-itinerary__timeline" ref={itineraryRef}>
          {steps.map((step, idx) => (
            <div key={idx} className="pdp-itinerary__step pdp-itinerary__step--hidden">
              <div className="pdp-itinerary__dot" />
              <div className="pdp-itinerary__step-title">{step.title}</div>
              {step.description && <div className="pdp-itinerary__step-desc">{step.description}</div>}
              <div className="pdp-itinerary__step-meta">
                {step.duration && <span><Clock size={12} /> {step.duration}</span>}
                {step.label     && <span>{step.label}</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="pdp-itinerary__map" ref={mapRef} />
      </div>
    </section>
  );
}

/* ==== MEETING POINT ==== */
interface MeetingProps {
  meetingInfo: any;
  meetingMapRef: React.RefObject<HTMLDivElement | null>;
  t: (key: string) => string;
}

export function MeetingPointSection({ meetingInfo, meetingMapRef, t }: MeetingProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!meetingInfo) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><MapPin size={22} /> {uiText('meeting_pickup', 'Meeting & pickup')}</h3>
      <div className="pdp-meeting__card">
        {meetingInfo.meetingType && (
          <div className="pdp-meeting__type"><MapPin size={14} /> {humanizeLabel(meetingInfo.meetingType)}</div>
        )}
        {meetingInfo.pickupDetails && <p className="pdp-meeting__instructions">{meetingInfo.pickupDetails}</p>}
        {meetingInfo.meetingPoints?.length > 0 && (
          <div>
            {meetingInfo.meetingPoints.map((mp: any, i: number) => (
              <div key={i} className="pdp-meeting__point">
                <div className="pdp-meeting__address">{mp.address}</div>
                {mp.instructions && <div className="pdp-meeting__instructions">{mp.instructions}</div>}
              </div>
            ))}
            {meetingInfo.meetingPoints.some((mp: any) => mp.lat && mp.lng) && (
              <div className="pdp-meeting__map" ref={meetingMapRef} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* ==== GUEST PHOTOS ==== */
interface GuestPhotosProps {
  photos: string[];
  onOpen: (images: string[], idx: number) => void;
  t: (key: string) => string;
}

export function GuestPhotosSection({ photos, onOpen, t }: GuestPhotosProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!photos.length) return null;
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Camera size={22} /> {uiText('guest_photos', 'Guest photos')}</h3>
      <div className="pdp-photos__grid">
        {photos.map((photo, i) => (
          <div key={i} className="pdp-photos__item" role="button" tabIndex={0} aria-label={`Guest photo ${i + 1}`}
            onClick={() => onOpen(photos, i)}
            onKeyDown={(e) => e.key === 'Enter' && onOpen(photos, i)}>
            <img src={photo} alt={`Guest photo ${i + 1}`} loading="lazy" />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ==== AUDIO GUIDE ==== */
interface AudioGuideProps {
  audioGuide: any;
  t: (key: string) => string;
}

export function AudioGuideSection({ audioGuide, t }: AudioGuideProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  if (!audioGuide?.enabled) return null;
  return (
    <section className="pdp-section">
      <div className="pdp-audio">
        <div className="pdp-audio__title"><Headphones size={22} /> {uiText('audio_guide', 'Audio guide')}</div>
        {audioGuide.description && <p className="pdp-audio__desc">{audioGuide.description}</p>}
        {audioGuide.languages?.length > 0 && (
          <div className="pdp-guides__langs">
            {audioGuide.languages.map((lang: string, i: number) => (
              <span key={i} className="pdp-guides__lang">{lang}</span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ==== POLICY FAQ ==== */
interface PolicyFaqProps {
  faqs: { q: string; a: string }[];
  t: (key: string) => string;
}

export function PolicyFaqSection({ faqs, t }: PolicyFaqProps) {
  const uiText = (key: string, fallback: string) => { const r = t(key); return (!r || r === key) ? fallback : r; };
  return (
    <section className="pdp-section">
      <h3 className="pdp-section__title"><Info size={22} /> {uiText('faqs_policies', 'FAQs & policies')}</h3>
      <div className="pdp-important__groups">
        {faqs.map((item) => (
          <div key={item.q} className="pdp-important__group">
            <div className="pdp-important__group-title">{item.q}</div>
            <p style={{ color: 'var(--text-body)', lineHeight: 1.6, margin: 0 }}>{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
