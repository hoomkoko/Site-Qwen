'use client';

import React from 'react';
import { CheckCircle2, Languages, MapPin, ShieldCheck, Timer, Users } from 'lucide-react';
import type { PdpSummary, TourOptionViewModel } from '../lib/pdp-view-model';

interface TourValueSummaryProps {
  summary: PdpSummary;
  activeOption: TourOptionViewModel | null;
  uiText: (key: string, fallback: string) => string;
}

type ValueFactRow = { icon: React.ReactElement; label: string; value: string };

export function TourValueSummary({ summary, activeOption, uiText }: TourValueSummaryProps) {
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

  if (factRows.length === 0) return null;

  return (
    <section className="tour-pdp-section border-border mb-8 border-b pb-8" id="overview">
      <div className="md:pl-[208px]">
        <div className="border-border grid overflow-hidden rounded-lg border bg-white sm:grid-cols-2">
          {factRows.map((row, index) => {
            const isLastOdd = factRows.length % 2 === 1 && index === factRows.length - 1;

            return (
              <div
                key={`${row.label}-${row.value}`}
                className={`border-border flex items-start gap-3 border-b p-4 last:border-b-0 ${
                  isLastOdd ? 'sm:col-span-2' : 'sm:odd:border-r'
                }`}
              >
                <span className="text-marine mt-0.5 shrink-0">{row.icon}</span>
                <span>
                  <span className="text-muted-foreground block text-xs font-semibold tracking-wide uppercase">
                    {row.label}
                  </span>
                  <span className="text-foreground text-sm leading-relaxed font-semibold">
                    {row.value}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
