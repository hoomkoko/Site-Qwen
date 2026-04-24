'use client';

import React from 'react';
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Languages,
  MapPin,
  ShieldCheck,
  Timer,
  Users,
} from 'lucide-react';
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
    summary.cancellationLabel
      ? {
          icon: <ShieldCheck size={18} />,
          label: uiText('free_cancellation', 'Free cancellation'),
          value: summary.cancellationLabel,
        }
      : null,
    summary.durationLabel
      ? {
          icon: <Timer size={17} />,
          label: uiText('duration', 'Duration'),
          value: summary.durationLabel,
        }
      : null,
    summary.ticketTypeLabel
      ? {
          icon: <CalendarDays size={17} />,
          label: uiText('ticket_type', 'Ticket type'),
          value: summary.ticketTypeLabel,
        }
      : null,
    languageValue
      ? {
          icon: <Languages size={17} />,
          label: uiText('guide_language', 'Guide language'),
          value: languageValue,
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
    activeOption?.skipTheLineLabel
      ? {
          icon: <BadgeCheck size={17} />,
          label: uiText('skip_the_line', 'Skip the line'),
          value: activeOption.skipTheLineLabel,
        }
      : null,
  ].filter((item): item is ValueFactRow => Boolean(item));

  if (factRows.length === 0) return null;
  const visibleRows = factRows.slice(0, 6);

  return (
    <TourSectionShell
      id="overview"
      title={uiText('about_this_activity', 'About this activity')}
      density="tight"
    >
      <div className="grid max-w-[760px] gap-5">
        {visibleRows.map((row) => (
          <div key={`${row.label}-${row.value}`} className="flex items-start gap-3">
            <span className="text-foreground mt-0.5 shrink-0">{row.icon}</span>
            <span className="min-w-0">
              <span className="text-foreground block text-sm font-black">{row.label}</span>
              <span className="text-muted-foreground mt-0.5 block text-sm leading-relaxed">
                {row.value}
              </span>
            </span>
          </div>
        ))}
      </div>
    </TourSectionShell>
  );
}
