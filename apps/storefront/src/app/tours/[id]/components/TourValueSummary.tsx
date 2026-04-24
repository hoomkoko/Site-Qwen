'use client';

import React from 'react';
import { CheckCircle2, Languages, MapPin, ShieldCheck, Timer, Users } from 'lucide-react';
import { TourSectionShell } from './TourSectionShell';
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
  const visibleRows = factRows.slice(0, 6);
  const lastDesktopRowStart =
    visibleRows.length % 2 === 0 ? visibleRows.length - 2 : visibleRows.length - 1;

  return (
    <TourSectionShell id="overview" title={uiText('at_a_glance', 'At a glance')} density="tight">
      <div className="border-border grid border-y sm:grid-cols-2">
        {visibleRows.map((row, index) => {
          const isLeftColumn = index % 2 === 0;
          const isLastMobileRow = index === visibleRows.length - 1;
          const isLastDesktopRow = index >= lastDesktopRowStart;

          return (
            <div
              key={`${row.label}-${row.value}`}
              className={`border-border flex min-h-[76px] items-start gap-3 border-b py-4 ${
                isLastMobileRow ? 'border-b-0' : ''
              } ${isLeftColumn ? 'sm:border-r sm:pr-5' : 'sm:pl-5'} ${
                isLastDesktopRow ? 'sm:border-b-0' : ''
              }`}
            >
              <span className="text-marine mt-0.5 shrink-0">{row.icon}</span>
              <span className="min-w-0">
                <span className="text-muted-foreground block text-[0.68rem] font-black tracking-[0.08em] uppercase">
                  {row.label}
                </span>
                <span className="text-foreground mt-1 block text-sm leading-relaxed font-semibold">
                  {row.value}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </TourSectionShell>
  );
}
