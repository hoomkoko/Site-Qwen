'use client';

import React from 'react';
import {
  BadgeCheck,
  CalendarCheck,
  Clock3,
  CreditCard,
  Headphones,
  ShieldCheck,
} from 'lucide-react';
import type { PdpAudioGuide, PdpSummary, TourOptionViewModel } from '../lib/pdp-view-model';

interface TourValueSummaryProps {
  summary: PdpSummary;
  activeOption: TourOptionViewModel | null;
  audioGuide?: PdpAudioGuide;
  uiText: (key: string, fallback: string) => string;
}

type ValueFactRow = {
  icon: React.ReactElement;
  label: string;
  value?: string | null;
};

export function TourValueSummary({
  summary,
  activeOption,
  audioGuide,
  uiText,
}: TourValueSummaryProps) {
  const languageValue = activeOption?.languages.length
    ? activeOption.languages.join(', ')
    : summary.guideLabel;
  const audioGuideValue =
    audioGuide?.enabled && audioGuide.languages.length > 0 ? audioGuide.languages.join(', ') : null;

  const factRows: ValueFactRow[] = [
    summary.cancellationLabel
      ? {
          icon: <CalendarCheck size={26} strokeWidth={2.2} />,
          label: uiText('free_cancellation', 'Free cancellation'),
          value: summary.cancellationLabel,
        }
      : null,
    summary.reserveNowPayLater || activeOption?.reserveNowPay
      ? {
          icon: <CreditCard size={26} strokeWidth={2.2} />,
          label: uiText('reserve_now_pay_later_title', 'Reserve now & pay later'),
          value: uiText(
            'reserve_now_pay_later_description',
            'Keep your travel plans flexible - book your spot and pay nothing today.'
          ),
        }
      : null,
    summary.durationLabel
      ? {
          icon: <Clock3 size={26} strokeWidth={2.2} />,
          label: summary.durationLabel,
          value: uiText(
            'check_availability_starting_times',
            'Check availability to see starting times'
          ),
        }
      : null,
    activeOption?.skipTheLineLabel
      ? {
          icon: <BadgeCheck size={26} strokeWidth={2.2} />,
          label: activeOption.skipTheLineLabel,
        }
      : null,
    audioGuide?.enabled
      ? {
          icon: <Headphones size={26} strokeWidth={2.2} />,
          label: uiText('audio_guide_included', 'Audio guide included'),
          value: audioGuideValue || languageValue,
        }
      : languageValue
        ? {
            icon: <ShieldCheck size={26} strokeWidth={2.2} />,
            label: uiText('guide_language', 'Guide language'),
            value: languageValue,
          }
        : null,
  ].filter((item): item is ValueFactRow => Boolean(item));

  if (factRows.length === 0) return null;

  return (
    <section id="overview" className="tour-pdp-section py-7">
      <h2 className="text-foreground m-0 mb-6 text-2xl leading-tight font-black">
        {uiText('about_this_activity', 'About this activity')}
      </h2>
      <div className="grid max-w-[900px] gap-7">
        {factRows.map((row) => (
          <div key={`${row.label}-${row.value ?? ''}`} className="flex items-start gap-4">
            <span className="text-foreground mt-0.5 shrink-0">{row.icon}</span>
            <span className="min-w-0">
              <span className="text-foreground block text-lg leading-snug font-black">
                {row.label}
              </span>
              {row.value ? (
                <span className="text-muted-foreground mt-1 block text-base leading-relaxed">
                  {row.value}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
