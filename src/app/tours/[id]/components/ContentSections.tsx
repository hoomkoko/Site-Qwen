'use client';
import { Check, X, Star, MapPin, Clock, Info, Camera, Headphones } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { sanitizeHtml } from '@/lib/security';
import Image from 'next/image';

/* eslint-disable @typescript-eslint/no-explicit-any */

/* ==== INCLUSIONS / EXCLUSIONS ==== */
interface InclusionsProps {
  inclusions: string[];
  exclusions: string[];
  t: (key: string) => string;
}

export function InclusionsExclusionsSection({ inclusions, exclusions, t }: InclusionsProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!inclusions.length && !exclusions.length) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <Check size={22} /> {uiText('whats_included', "What's included")}
      </h3>
      <div className="grid gap-8 sm:grid-cols-2">
        {inclusions.length > 0 && (
          <div>
            <div className="mb-3 font-bold text-green-700">{uiText('included', 'Included')}</div>
            {inclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <Check size={16} className="mt-0.5 shrink-0 text-green-600" />
                <span>{humanizeLabel(item)}</span>
              </div>
            ))}
          </div>
        )}
        {exclusions.length > 0 && (
          <div>
            <div className="mb-3 font-bold text-red-600">
              {uiText('not_included', 'Not included')}
            </div>
            {exclusions.map((item, i) => (
              <div key={i} className="mb-2 flex items-start gap-2 text-sm">
                <X size={16} className="mt-0.5 shrink-0 text-red-400" />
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
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!highlights.length) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <Star size={22} /> {uiText('highlights', 'Highlights')}
      </h3>
      <div className="flex flex-col gap-3">
        {highlights.map((h, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="bg-marine/10 text-marine inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold">
              {i + 1}
            </div>
            <span className="text-foreground">{humanizeLabel(h)}</span>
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
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!fullDesc) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <Info size={22} /> {uiText('full_description', 'Full description')}
      </h3>
      <div
        className="prose prose-sm text-muted-foreground max-w-none"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(fullDesc) }}
      />
    </section>
  );
}

/* ==== IMPORTANT INFORMATION ==== */
interface ImportantProps {
  whatToBring: string[];
  notAllowed?: string[];
  notSuitableFor: string[];
  knowBeforeYouGo: string[];
  flatItems?: string[];
  t: (key: string) => string;
}

export function ImportantInformationSection({
  whatToBring,
  notAllowed = [],
  notSuitableFor,
  knowBeforeYouGo,
  flatItems = [],
  t,
}: ImportantProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (
    !whatToBring.length &&
    !notAllowed.length &&
    !notSuitableFor.length &&
    !knowBeforeYouGo.length &&
    !flatItems.length
  )
    return null;

  const hasTopGrid = whatToBring.length > 0 || notAllowed.length > 0 || notSuitableFor.length > 0;

  return (
    <section
      style={{
        background: '#f8fafc',
        borderRadius: '1.5rem',
        padding: '2rem',
        marginBottom: '3rem',
      }}
    >
      <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '2rem', color: '#0f172a' }}>
        {uiText('important_info', 'Important information')}
      </h2>

      {/* Top grid: What to bring + Not allowed + Not suitable for */}
      {hasTopGrid && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '3rem',
            marginBottom: knowBeforeYouGo.length > 0 || flatItems.length > 0 ? '2.5rem' : 0,
          }}
        >
          {whatToBring.length > 0 && (
            <div>
              <h3
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: '#0f172a',
                  marginBottom: '1rem',
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#0891b2', fontSize: '1.25rem' }}
                >
                  backpack
                </span>
                {uiText('what_to_bring', 'What to bring')}
              </h3>
              <ul
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                }}
              >
                {whatToBring.map((item, i) => (
                  <li
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.625rem',
                      fontSize: '0.875rem',
                      color: '#334155',
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: '#0891b2',
                        flexShrink: 0,
                        marginTop: '0.35rem',
                      }}
                    />
                    {humanizeLabel(item)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {notAllowed.length > 0 && (
            <div>
              <h3
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: '#0f172a',
                  marginBottom: '1rem',
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#f97316', fontSize: '1.25rem' }}
                >
                  do_not_disturb_on
                </span>
                {uiText('not_allowed', 'Not allowed')}
              </h3>
              <ul
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                }}
              >
                {notAllowed.map((item, i) => (
                  <li
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.625rem',
                      fontSize: '0.875rem',
                      color: '#334155',
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: '#f97316',
                        flexShrink: 0,
                        marginTop: '0.35rem',
                      }}
                    />
                    {humanizeLabel(item)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {notSuitableFor.length > 0 && (
            <div>
              <h3
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: '#0f172a',
                  marginBottom: '1rem',
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#dc2626', fontSize: '1.25rem' }}
                >
                  error
                </span>
                {uiText('not_suitable_for', 'Not suitable for')}
              </h3>
              <ul
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                }}
              >
                {notSuitableFor.map((item, i) => (
                  <li
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.625rem',
                      fontSize: '0.875rem',
                      color: '#334155',
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: '#dc2626',
                        flexShrink: 0,
                        marginTop: '0.35rem',
                      }}
                    />
                    {humanizeLabel(item)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Know before you go */}
      {knowBeforeYouGo.length > 0 && (
        <div
          style={{
            borderTop: hasTopGrid ? '1px solid #e2e8f0' : 'none',
            paddingTop: hasTopGrid ? '2rem' : 0,
            marginBottom: flatItems.length > 0 ? '2rem' : 0,
          }}
        >
          <h3 style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', marginBottom: '1rem' }}>
            {uiText('know_before_you_go', 'Know before you go')}
          </h3>
          <ul
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.625rem',
              listStyle: 'none',
              margin: 0,
              padding: 0,
            }}
          >
            {knowBeforeYouGo.map((item, i) => (
              <li
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.625rem',
                  fontSize: '0.875rem',
                  color: '#334155',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#64748b',
                    flexShrink: 0,
                    marginTop: '0.35rem',
                  }}
                />
                {humanizeLabel(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Legacy important info fallback */}
      {flatItems.length > 0 && (
        <div
          style={{
            borderTop: hasTopGrid || knowBeforeYouGo.length > 0 ? '1px solid #e2e8f0' : 'none',
            paddingTop: hasTopGrid || knowBeforeYouGo.length > 0 ? '2rem' : 0,
          }}
        >
          <h3 style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', marginBottom: '1rem' }}>
            {uiText('additional_information', 'Additional details')}
          </h3>
          <ul
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.625rem',
              listStyle: 'none',
              margin: 0,
              padding: 0,
            }}
          >
            {flatItems.map((item, i) => (
              <li
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.625rem',
                  fontSize: '0.875rem',
                  color: '#334155',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#64748b',
                    flexShrink: 0,
                    marginTop: '0.35rem',
                  }}
                />
                {humanizeLabel(item)}
              </li>
            ))}
          </ul>
        </div>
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
  mapLoaded: boolean;
  t: (key: string) => string;
}

import React from 'react';

export function ItinerarySection({ steps, mapRef, itineraryRef, mapLoaded, t }: ItineraryProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!steps.length) return null;

  return (
    <section
      style={{ marginBottom: '3rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '3rem' }}
    >
      <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '2rem' }}>
        {uiText('itinerary', 'Itinerary')}
      </h2>
      <div style={{ display: 'flex', gap: '3rem', alignItems: 'flex-start' }}>
        {/* Left: vertical timeline */}
        <div
          ref={itineraryRef}
          style={{ flex: '0 0 auto', width: '45%', position: 'relative', paddingLeft: '2rem' }}
        >
          {/* Vertical connector line */}
          <div
            style={{
              position: 'absolute',
              left: '11px',
              top: '8px',
              bottom: '8px',
              width: '2px',
              background: '#f1f5f9',
            }}
          />
          {steps.map((step, i) => (
            <div
              key={i}
              style={{ position: 'relative', marginBottom: i < steps.length - 1 ? '3rem' : 0 }}
            >
              {/* Dot */}
              <span
                style={{
                  position: 'absolute',
                  left: '-30px',
                  top: '4px',
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: '#fff',
                  border: '2px solid var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'var(--color-primary)',
                    flexShrink: 0,
                  }}
                />
              </span>
              <h4 style={{ fontWeight: 700, color: '#0f172a', fontSize: '1.125rem', margin: 0 }}>
                {step.title}
              </h4>
              {step.description && (
                <p
                  style={{
                    color: '#64748b',
                    fontSize: '0.875rem',
                    marginTop: '0.5rem',
                    marginBottom: 0,
                  }}
                >
                  {step.description}
                </p>
              )}
              {(step.duration || step.label) && (
                <p
                  style={{
                    fontSize: '0.75rem',
                    color: '#94a3b8',
                    marginTop: '0.375rem',
                    marginBottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                  }}
                >
                  {step.duration && (
                    <>
                      <Clock size={11} /> {step.duration}
                    </>
                  )}
                  {step.duration && step.label && ' · '}
                  {step.label}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Right: map */}
        <div
          style={{
            flex: 1,
            height: 400,
            background: '#f1f5f9',
            borderRadius: '1.5rem',
            overflow: 'hidden',
            position: 'relative',
            border: '1px solid #e2e8f0',
          }}
        >
          <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
          {!mapLoaded && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  textAlign: 'center',
                  padding: '1.5rem',
                  background: 'rgba(255,255,255,0.9)',
                  backdropFilter: 'blur(8px)',
                  borderRadius: '1rem',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.12)',
                  maxWidth: 280,
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: '2.5rem',
                    color: 'var(--color-primary)',
                    display: 'block',
                    marginBottom: '0.5rem',
                  }}
                >
                  map
                </span>
                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Interactive Map</p>
                <p
                  style={{
                    fontSize: '0.75rem',
                    color: '#64748b',
                    marginTop: '0.25rem',
                    marginBottom: 0,
                  }}
                >
                  Book to see full live location tracking of our yacht route.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ==== MEETING POINT ==== */
interface MeetingPoint {
  address: string;
  instructions?: string;
  lat?: number;
  lng?: number;
}
interface MeetingInfo {
  meetingType?: string;
  pickupDetails?: string;
  meetingPoints?: MeetingPoint[];
}
interface MeetingProps {
  meetingInfo: MeetingInfo | null | undefined;
  meetingMapRef: React.RefObject<HTMLDivElement | null>;
  t: (key: string) => string;
}

export function MeetingPointSection({ meetingInfo, meetingMapRef, t }: MeetingProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!meetingInfo) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <MapPin size={22} /> {uiText('meeting_pickup', 'Meeting & pickup')}
      </h3>
      <div className="border-border bg-muted/30 rounded-2xl border p-5">
        {meetingInfo.meetingType && (
          <div className="text-marine mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin size={14} /> {humanizeLabel(meetingInfo.meetingType)}
          </div>
        )}
        {meetingInfo.pickupDetails && (
          <p className="text-muted-foreground text-sm">{meetingInfo.pickupDetails}</p>
        )}
        {(meetingInfo.meetingPoints?.length ?? 0) > 0 && (
          <div>
            {(meetingInfo.meetingPoints ?? []).map((mp, i) => (
              <div key={i} className="mt-3">
                <div className="text-foreground font-semibold">{mp.address}</div>
                {mp.instructions && (
                  <div className="text-muted-foreground text-sm">{mp.instructions}</div>
                )}
              </div>
            ))}
            {(meetingInfo.meetingPoints ?? []).some((mp) => mp.lat && mp.lng) && (
              <div className="mt-4 h-[280px] overflow-hidden rounded-xl" ref={meetingMapRef} />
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
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!photos.length) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <Camera size={22} /> {uiText('guest_photos', 'Guest photos')}
      </h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {photos.map((photo, i) => (
          <div
            key={i}
            className="relative aspect-square cursor-pointer overflow-hidden rounded-xl"
            role="button"
            tabIndex={0}
            aria-label={`Guest photo ${i + 1}`}
            onClick={() => onOpen(photos, i)}
            onKeyDown={(e) => e.key === 'Enter' && onOpen(photos, i)}
          >
            <Image
              src={photo}
              alt={`Guest photo ${i + 1}`}
              fill
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ==== AUDIO GUIDE ==== */
interface AudioGuide {
  enabled?: boolean;
  languages?: string[];
  description?: string;
}
interface AudioGuideProps {
  audioGuide: AudioGuide | null | undefined;
  t: (key: string) => string;
}

export function AudioGuideSection({ audioGuide, t }: AudioGuideProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!audioGuide?.enabled) return null;
  return (
    <section className="border-border mb-10 border-b pb-10">
      <div className="bg-muted/30 rounded-2xl p-5">
        <div className="text-foreground mb-2 flex items-center gap-2 text-lg font-bold">
          <Headphones size={22} /> {uiText('audio_guide', 'Audio guide')}
        </div>
        {audioGuide.description && (
          <p className="text-muted-foreground text-sm">{audioGuide.description}</p>
        )}
        {(audioGuide.languages?.length ?? 0) > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {(audioGuide.languages ?? []).map((lang: string, i: number) => (
              <span
                key={i}
                className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
              >
                {lang}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ==== EXPERIENCE SECTION (Highlights + Description + Inclusions) ==== */
interface ExperienceProps {
  highlights: string[];
  fullDesc?: string;
  inclusions: string[];
  exclusions: string[];
  t: (key: string) => string;
}

export function ExperienceSection({
  highlights,
  fullDesc,
  inclusions,
  exclusions,
  t,
}: ExperienceProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  if (!highlights.length && !fullDesc && !inclusions.length && !exclusions.length) return null;

  const labelStyle: React.CSSProperties = {
    fontWeight: 700,
    color: '#0f172a',
    textTransform: 'uppercase',
    fontSize: '0.75rem',
    letterSpacing: '0.1em',
    paddingTop: '0.25rem',
    flexShrink: 0,
  };
  const rowStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '160px 1fr',
    gap: '1rem',
    marginBottom: '2rem',
  };

  return (
    <section
      style={{ marginBottom: '3rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '3rem' }}
    >
      <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '2rem' }}>
        {uiText('experience', 'Experience')}
      </h2>

      {/* Highlights row */}
      {highlights.length > 0 && (
        <div style={rowStyle}>
          <span style={labelStyle}>{uiText('highlights', 'Highlights')}</span>
          <ul
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              listStyle: 'none',
              margin: 0,
              padding: 0,
            }}
          >
            {highlights.map((h, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#0891b2', fontWeight: 700, flexShrink: 0 }}
                >
                  check
                </span>
                <span style={{ color: '#334155' }}>{humanizeLabel(h)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Full description row */}
      {fullDesc && (
        <div style={rowStyle}>
          <span style={labelStyle}>{uiText('full_description', 'Full description')}</span>
          <div
            style={{ color: '#475569', lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(fullDesc) }}
          />
        </div>
      )}

      {/* Includes row */}
      {inclusions.length > 0 && (
        <div style={{ ...rowStyle, marginBottom: exclusions.length > 0 ? '2rem' : 0 }}>
          <span style={labelStyle}>{uiText('included', 'Includes')}</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
            <div>
              <h4
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 700,
                  marginBottom: '1rem',
                  fontSize: '0.9375rem',
                  color: '#0f172a',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>
                  local_activity
                </span>
                {uiText('tickets_activity', 'Tickets & activity')}
              </h4>
              <ul
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  fontSize: '0.875rem',
                  color: '#475569',
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                }}
              >
                {inclusions.map((item, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      className="material-symbols-outlined"
                      style={{ color: '#0891b2', fontSize: '1rem' }}
                    >
                      check
                    </span>
                    {humanizeLabel(item)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Not included row */}
      {exclusions.length > 0 && (
        <div style={{ ...rowStyle, marginBottom: 0 }}>
          <span style={labelStyle}>{uiText('not_included', 'Not included')}</span>
          <ul
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              fontSize: '0.875rem',
              color: '#475569',
              listStyle: 'none',
              margin: 0,
              padding: 0,
            }}
          >
            {exclusions.map((item, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#94a3b8', fontSize: '1rem' }}
                >
                  close
                </span>
                {humanizeLabel(item)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ==== ACTIVITY OVERVIEW GRID ==== */
interface ActivityOverviewProps {
  duration?: string;
  languages?: string[];
  isPrivate?: boolean;
  instantConfirmation?: boolean;
}

export function ActivityOverviewSection({
  duration,
  languages,
  isPrivate,
  instantConfirmation,
}: ActivityOverviewProps) {
  const items = [
    {
      icon: 'schedule',
      label: `Duration: ${duration || 'See options'}`,
      sub: 'Check availability to see starting times.',
    },
    {
      icon: 'person_celebrating',
      label: 'Live tour guide',
      sub: languages?.length ? languages.join(', ') : 'English',
    },
    {
      icon: 'flash_on',
      label: instantConfirmation ? 'Instant confirmation' : 'Confirmation within 24h',
      sub: "Don't wait—get your tickets right away.",
    },
    {
      icon: 'directions_boat',
      label: isPrivate ? 'Private group' : 'Small group',
      sub: isPrivate ? 'Only you and your party.' : 'Max group size applies.',
    },
  ];
  return (
    <section className="border-border mb-8 grid grid-cols-2 gap-4 rounded-2xl border bg-white p-5 md:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="flex items-start gap-3">
          <div className="bg-muted inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <span
              className="material-symbols-outlined"
              style={{ color: '#0f172a', fontSize: '1.25rem' }}
            >
              {item.icon}
            </span>
          </div>
          <div>
            <p className="text-foreground m-0 text-sm font-semibold">{item.label}</p>
            <p className="text-muted-foreground m-0 text-xs">{item.sub}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ==== POLICY FAQ ==== */
interface PolicyFaqProps {
  faqs: { q: string; a: string }[];
  t: (key: string) => string;
}

export function PolicyFaqSection({ faqs, t }: PolicyFaqProps) {
  const uiText = (key: string, fallback: string) => {
    const r = t(key);
    return !r || r === key ? fallback : r;
  };
  return (
    <section className="border-border mb-10 border-b pb-10">
      <h3 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
        <Info size={22} /> {uiText('faqs_policies', 'FAQs & policies')}
      </h3>
      <div className="flex flex-col gap-4">
        {faqs.map((item) => (
          <div key={item.q} className="bg-muted/30 rounded-xl p-4">
            <div className="text-foreground mb-1 font-semibold">{item.q}</div>
            <p style={{ color: 'var(--text-body)', lineHeight: 1.6, margin: 0 }}>{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
