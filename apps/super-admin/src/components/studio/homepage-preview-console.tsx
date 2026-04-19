'use client';

import { useMemo, useState } from 'react';

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
type PreviewLocale = 'default' | 'en-GB' | 'tr-TR';

const DEVICE_OPTIONS: Array<{ id: PreviewDevice; label: string }> = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'mobile', label: 'Mobile' },
];

const LOCALE_OPTIONS: Array<{ id: PreviewLocale; label: string }> = [
  { id: 'default', label: 'Default' },
  { id: 'en-GB', label: 'en-GB' },
  { id: 'tr-TR', label: 'tr-TR' },
];

function localeLabel(locale: PreviewLocale) {
  if (locale === 'default') return 'Primary locale';
  if (locale === 'tr-TR') return 'Turkish storefront preview';
  return 'English storefront preview';
}

function decoratePreviewUrl(href: string, device: PreviewDevice, locale: PreviewLocale) {
  try {
    const url = new URL(href);
    url.searchParams.set('device', device);

    if (locale === 'default') {
      url.searchParams.delete('locale');
    } else {
      url.searchParams.set('locale', locale);
    }

    return url.toString();
  } catch {
    return href;
  }
}

export function HomepagePreviewConsole({
  heroTitle,
  heroSubtitle,
  blockCount,
  featuredTourCount,
  destinationCount,
  pendingChangeCount,
  previewUrls,
}: {
  heroTitle: string;
  heroSubtitle?: string | null;
  blockCount: number;
  featuredTourCount: number;
  destinationCount: number;
  pendingChangeCount: number;
  previewUrls: {
    draft: string;
    live: string;
  };
}) {
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [locale, setLocale] = useState<PreviewLocale>('default');

  const previewFacts = useMemo(
    () => [
      { label: 'Blocks', value: blockCount },
      { label: 'Featured tours', value: featuredTourCount },
      { label: 'Destinations', value: destinationCount },
      { label: 'Pending changes', value: pendingChangeCount },
    ],
    [blockCount, destinationCount, featuredTourCount, pendingChangeCount]
  );
  const draftPreviewHref = useMemo(
    () => decoratePreviewUrl(previewUrls.draft, device, locale),
    [device, locale, previewUrls.draft]
  );
  const livePreviewHref = useMemo(
    () => decoratePreviewUrl(previewUrls.live, device, locale),
    [device, locale, previewUrls.live]
  );

  return (
    <section className="workspace-panel studio-section homepage-preview-console">
      <div className="homepage-preview-console-head">
        <div>
          <span className="panel-kicker">Preview console</span>
          <h3>Storefront preview</h3>
          <p className="inspector-copy">
            Open the real storefront homepage preview, keep the draft/live state visible, and carry
            your current device and locale review posture into the next tab.
          </p>
        </div>
        <div className="homepage-preview-console-links">
          <a href={draftPreviewHref} target="_blank" rel="noreferrer" className="panel-link">
            Open draft storefront
          </a>
          <a href={livePreviewHref} target="_blank" rel="noreferrer" className="panel-link">
            Open live storefront
          </a>
        </div>
      </div>

      <div
        className="homepage-preview-toggle-row"
        role="group"
        aria-label="Homepage preview toggles"
      >
        <div className="homepage-preview-toggle-group">
          {DEVICE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className="homepage-preview-toggle"
              data-active={device === option.id ? 'true' : undefined}
              onClick={() => setDevice(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="homepage-preview-toggle-group">
          {LOCALE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className="homepage-preview-toggle"
              data-active={locale === option.id ? 'true' : undefined}
              onClick={() => setLocale(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="homepage-preview-stage" data-device={device}>
        <div className="homepage-preview-shell">
          <div className="homepage-preview-toolbar">
            <span>{DEVICE_OPTIONS.find((option) => option.id === device)?.label} review</span>
            <span>{localeLabel(locale)}</span>
          </div>
          <div className="homepage-preview-surface">
            <div className="homepage-preview-hero">
              <span className="homepage-preview-chip">Homepage hero</span>
              <strong>{heroTitle}</strong>
              <p>{heroSubtitle?.trim() || 'Hero subtitle is still being edited in the draft.'}</p>
            </div>
            <div className="homepage-preview-link-meta">
              <span>Preview route</span>
              <strong>/preview/homepage</strong>
              <small>Draft and live buttons now open the customer-facing storefront shell.</small>
            </div>
            <div className="homepage-preview-facts">
              {previewFacts.map((fact) => (
                <div key={fact.label} className="homepage-preview-fact">
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
