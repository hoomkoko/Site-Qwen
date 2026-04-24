'use client';

import React from 'react';
import { Check, CheckCircle2, Languages, MapPin, ShieldCheck, Timer, Users } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import type { PdpFactItem, PdpSummary, TourOptionViewModel } from '../lib/pdp-view-model';

interface TourValueSummaryProps {
  summary: PdpSummary;
  highlights: string[];
  aboutActivityItems: PdpFactItem[];
  activeOption: TourOptionViewModel | null;
  uiText: (key: string, fallback: string) => string;
}

type ValueFactRow = { icon: React.ReactElement; label: string; value: string };

export function TourValueSummary({
  summary,
  highlights,
  aboutActivityItems,
  activeOption,
  uiText,
}: TourValueSummaryProps) {
  const languageValue = activeOption?.languages.length
    ? activeOption.languages.join(', ')
    : summary.guideLabel;
  const logisticsValue = activeOption?.logisticsSummary || summary.pickupLabel;

  const factRows: ValueFactRow[] = [
    summary.durationLabel
      ? {
          icon: <Timer size={17} />,
          label: uiText('duration', 'Duration'),
          value: summary.durationLabel,
        }
      : null,
    languageValue
      ? {
          icon: <Languages size={17} />,
          label: uiText('language', 'Language'),
          value: languageValue,
        }
      : null,
    summary.cancellationLabel
      ? {
          icon: <ShieldCheck size={17} />,
          label: uiText('cancellation', 'Cancellation'),
          value: summary.cancellationLabel,
        }
      : null,
    logisticsValue
      ? {
          icon: <MapPin size={17} />,
          label: uiText('meeting_pickup', 'Meeting & pickup'),
          value: logisticsValue,
        }
      : null,
    activeOption?.capacitySummary
      ? { icon: <Users size={17} />, label: 'Capacity', value: activeOption.capacitySummary }
      : null,
    summary.confirmationLabel
      ? {
          icon: <CheckCircle2 size={17} />,
          label: uiText('confirmation', 'Confirmation'),
          value: summary.confirmationLabel,
        }
      : null,
  ].filter((item): item is ValueFactRow => Boolean(item));

  const fallbackHighlights = aboutActivityItems
    .filter((item) => !['duration', 'language'].includes(item.id))
    .map((item) => `${item.label}: ${item.value}`);
  const valueBullets = (highlights.length ? highlights : fallbackHighlights).slice(0, 4);

  if (factRows.length === 0 && valueBullets.length === 0) return null;

  return (
    <section className="border-border mb-6 border-b pb-6" id="overview">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="text-muted-foreground m-0 text-xs font-bold tracking-wide uppercase">
            Experience summary
          </p>
          <h2 className="text-foreground m-0 mt-1 text-xl font-black">
            {uiText('activity_overview', 'Activity overview')}
          </h2>
          {valueBullets.length > 0 ? (
            <div className="mt-4 grid gap-2">
              {valueBullets.map((item) => (
                <div key={item} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-success)] text-[var(--color-success)]">
                    <Check size={13} strokeWidth={2.5} />
                  </span>
                  <span className="text-foreground">{compactSummaryText(humanizeLabel(item))}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {factRows.length > 0 ? (
          <div className="border-border bg-card rounded-lg border p-3">
            <div className="grid gap-1">
              {factRows.map((row) => (
                <div
                  key={`${row.label}-${row.value}`}
                  className="flex items-start gap-3 rounded-md px-2 py-2"
                >
                  <span className="text-marine mt-0.5 shrink-0">{row.icon}</span>
                  <span>
                    <span className="text-muted-foreground block text-xs font-semibold">
                      {row.label}
                    </span>
                    <span className="text-foreground text-sm font-semibold">{row.value}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function compactSummaryText(value: string) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 220) return normalized;
  return `${normalized.slice(0, 217).trimEnd()}...`;
}
