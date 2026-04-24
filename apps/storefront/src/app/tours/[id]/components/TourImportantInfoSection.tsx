'use client';

import React from 'react';
import { Backpack, Ban, AlertCircle, Check, Headphones } from 'lucide-react';
import { humanizeLabel } from './pdpUtils';
import { TourSectionShell } from './TourSectionShell';

interface TourImportantInfoSectionProps {
  whatToBring: string[];
  notAllowed: string[];
  notSuitableFor: string[];
  knowBeforeYouGo: string[];
  guideInfo?: {
    inPersonType: string | null;
    supportedLangs: {
      language: string;
      inPerson: boolean;
      audio: boolean;
      written: boolean;
    }[];
  };
  audioGuide?: {
    enabled: boolean;
    description: string | null;
    languages: string[];
  };
  uiText: (key: string, fallback: string) => string;
}

interface InfoGroupProps {
  title: string;
  items: string[];
  icon: React.ReactNode;
}

function InfoGroup({ title, items, icon }: InfoGroupProps) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="text-foreground m-0 mb-2 flex items-center gap-2 text-sm font-black">
        {icon}
        {title}
      </h3>
      <ul className="m-0 list-disc space-y-1.5 pl-5">
        {items.map((item, i) => (
          <li key={i} className="text-body text-sm leading-relaxed">
            {humanizeLabel(item)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TourImportantInfoSection({
  whatToBring,
  notAllowed,
  notSuitableFor,
  knowBeforeYouGo,
  guideInfo,
  audioGuide,
  uiText,
}: TourImportantInfoSectionProps) {
  const hasGuideInfo = Boolean(
    guideInfo?.supportedLangs.some((lang) => lang.inPerson || lang.audio || lang.written) ||
    guideInfo?.inPersonType ||
    (audioGuide?.enabled && (audioGuide.description || audioGuide.languages.length > 0))
  );
  const hasContent =
    whatToBring.length > 0 ||
    notAllowed.length > 0 ||
    notSuitableFor.length > 0 ||
    knowBeforeYouGo.length > 0 ||
    hasGuideInfo;

  if (!hasContent) return null;

  const hasTopGrid = whatToBring.length > 0 || notAllowed.length > 0 || notSuitableFor.length > 0;

  return (
    <TourSectionShell id="important-info" title={uiText('important_info', 'Important info')}>
      {hasTopGrid && (
        <div className="grid max-w-[760px] grid-cols-1 gap-6 sm:grid-cols-2">
          <InfoGroup
            title={uiText('what_to_bring', 'What to bring')}
            items={whatToBring}
            icon={<Backpack size={18} className="shrink-0 text-[var(--color-info)]" />}
          />
          <InfoGroup
            title={uiText('not_allowed', 'Not allowed')}
            items={notAllowed}
            icon={<Ban size={18} className="shrink-0 text-[var(--color-warning)]" />}
          />
          <InfoGroup
            title={uiText('not_suitable_for', 'Not suitable for')}
            items={notSuitableFor}
            icon={<AlertCircle size={18} className="shrink-0 text-[var(--color-error)]" />}
          />
        </div>
      )}

      {knowBeforeYouGo.length > 0 && (
        <div className={hasTopGrid ? 'mt-6' : 'max-w-[760px]'}>
          <h3 className="text-foreground m-0 mb-2 text-sm font-black">
            {uiText('know_before_you_go', 'Know before you go')}
          </h3>
          <ul className="text-muted-foreground m-0 max-w-[760px] list-disc space-y-1.5 pl-5">
            {knowBeforeYouGo.map((item, i) => (
              <li key={i} className="text-sm leading-relaxed">
                {humanizeLabel(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasGuideInfo && (
        <div className={hasTopGrid || knowBeforeYouGo.length > 0 ? 'mt-6 max-w-[760px]' : ''}>
          <h3 className="text-foreground m-0 mb-3 text-sm font-black">
            {uiText('guide_options', 'Guide options')}
          </h3>
          {guideInfo?.inPersonType === 'OFFICIAL' ? (
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--color-success)]">
              <Check size={17} /> {uiText('official_guide', 'Official guide available')}
            </div>
          ) : null}
          {guideInfo?.inPersonType && guideInfo.inPersonType !== 'OFFICIAL' ? (
            <p className="text-muted-foreground m-0 mb-4 text-sm leading-relaxed">
              {humanizeLabel(guideInfo.inPersonType)}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-3">
            <GuideLanguageGroup
              title={uiText('in_person_guide', 'In-person guide')}
              languages={guideInfo?.supportedLangs.filter((lang) => lang.inPerson) ?? []}
            />
            <GuideLanguageGroup
              title={uiText('audio_guide', 'Audio guide')}
              languages={guideInfo?.supportedLangs.filter((lang) => lang.audio) ?? []}
            />
            <GuideLanguageGroup
              title={uiText('written_guide', 'Written guide')}
              languages={guideInfo?.supportedLangs.filter((lang) => lang.written) ?? []}
            />
          </div>

          {audioGuide?.enabled && (audioGuide.description || audioGuide.languages.length > 0) ? (
            <div className="mt-5">
              <div className="text-foreground mb-2 flex items-center gap-2 text-sm font-semibold">
                <Headphones size={16} className="text-marine" />
                {uiText('audio_guide_details', 'Audio guide details')}
              </div>
              {audioGuide.description ? (
                <p className="text-muted-foreground m-0 mb-3 text-sm leading-relaxed">
                  {audioGuide.description}
                </p>
              ) : null}
              {audioGuide.languages.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {audioGuide.languages.map((lang) => (
                    <span
                      key={lang}
                      className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </TourSectionShell>
  );
}

function GuideLanguageGroup({
  title,
  languages,
}: {
  title: string;
  languages: { language: string }[];
}) {
  if (!languages.length) return null;
  return (
    <div>
      <div className="text-muted-foreground mb-2 text-xs font-bold tracking-wide uppercase">
        {title}
      </div>
      <div className="flex flex-wrap gap-2">
        {languages.map((lang) => (
          <span
            key={`${title}-${lang.language}`}
            className="bg-marine/10 text-marine rounded-full px-3 py-1 text-xs font-semibold"
          >
            {lang.language}
          </span>
        ))}
      </div>
    </div>
  );
}
