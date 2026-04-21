'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { StudioMutationState } from '@/app/(protected)/tours/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import type { MediaPickerAsset } from '@/components/feature/media/media-picker-field';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { OptionStudioDrawer } from './option-studio-drawer';
import { PreviewDialog } from './preview-dialog';
import { RightRail } from './right-rail';
import { TourStudioEditorForm } from './tour-studio-editor-form';
import {
  type FormSection,
  SECTION_CARDS,
  resolveTabForSection,
  getFirstSectionForTab,
} from './tour-studio-section-cards';
import { DEFAULT_TAB, TAB_OVERVIEW_IDS, type TourStudioTabId } from './tour-studio-tab-defs';
import { TourStudioTabNav } from './tour-studio-tab-nav';
import { WorkspaceHeader } from './workspace-header';

// ─── Types ────────────────────────────────────────────────────────────────────

type OnboardingStep = 'option' | 'media' | 'pricing' | 'studio';

type DrawerState = 'closed' | 'list' | string; // 'closed' | 'list' | optionId

function formatPricingBasisLabel(value: string | null | undefined) {
  const normalized = (value ?? '').trim();
  if (!normalized) return 'Pricing basis pending';
  return normalized
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// ─── Main workspace ───────────────────────────────────────────────────────────

export function TourStudioWorkspace({
  studio,
  mediaAssets,
  releaseFeedbackStatus,
  releaseFeedbackMessage,
  onboarding = false,
  onboardingStep = 'option',
  initialSection,
  initialTab = DEFAULT_TAB,
  showPhase3Nav = true,
  initialOptionId = null,
  createOptionInDrawer = false,
  openOptionsDrawer = false,
  initialPreviewOpen = false,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  releaseFeedbackStatus: 'success' | 'error' | null;
  releaseFeedbackMessage: string | null;
  onboarding?: boolean;
  onboardingStep?: OnboardingStep;
  initialSection?: FormSection;
  initialTab?: TourStudioTabId;
  showPhase3Nav?: boolean;
  initialOptionId?: string | null;
  createOptionInDrawer?: boolean;
  openOptionsDrawer?: boolean;
  initialPreviewOpen?: boolean;
}) {
  const router = useRouter();
  const sectionByOnboardingStep: Record<OnboardingStep, FormSection> = {
    option: 'options-overview',
    media: 'media',
    pricing: 'options-overview',
    studio: 'basics',
  };
  const initialFocusedSection = onboarding
    ? sectionByOnboardingStep[onboardingStep]
    : (initialSection ?? getFirstSectionForTab(initialTab));

  const [onboardingActive, setOnboardingActive] = useState(onboarding);
  const [focusedSection, setFocusedSection] = useState<FormSection>(initialFocusedSection);
  const [activeTab, setActiveTab] = useState<TourStudioTabId>(() =>
    onboarding ? resolveTabForSection(sectionByOnboardingStep[onboardingStep]) : initialTab
  );
  const requiresFirstOption = studio.options.length === 0;
  const [previewOpen, setPreviewOpen] = useState(initialPreviewOpen);
  const [editorDirty, setEditorDirty] = useState(false);
  const [drawerState, setDrawerState] = useState<DrawerState>(
    initialOptionId
      ? initialOptionId
      : createOptionInDrawer || requiresFirstOption
        ? 'create'
        : openOptionsDrawer || (onboarding && onboardingStep === 'option')
          ? requiresFirstOption
            ? 'create'
            : 'list'
          : 'closed'
  );

  const handleFocusSection = useCallback((section: FormSection) => {
    setFocusedSection(section);
    setActiveTab(resolveTabForSection(section));
  }, []);

  const handleTabChange = useCallback((tab: TourStudioTabId) => {
    setActiveTab(tab);
    setFocusedSection(getFirstSectionForTab(tab));
  }, []);
  const handleOpenPreview = useCallback(() => setPreviewOpen(true), []);
  const handleClosePreview = useCallback(() => setPreviewOpen(false), []);
  const handleOpenOptions = useCallback(
    () => setDrawerState(requiresFirstOption ? 'create' : 'list'),
    [requiresFirstOption]
  );
  const handleOpenOption = useCallback((optionId: string) => setDrawerState(optionId), []);
  const handleCloseDrawer = useCallback(() => {
    if (requiresFirstOption) {
      setDrawerState('create');
      return;
    }

    setDrawerState('closed');
  }, [requiresFirstOption]);
  const handleAfterOptionSave = useCallback(
    (result?: Pick<StudioMutationState, 'entityId'>) => {
      const completedFirstOption = requiresFirstOption && Boolean(result?.entityId);

      if (completedFirstOption) {
        setOnboardingActive(false);
        setDrawerState('closed');
        handleFocusSection('options-overview');
        router.replace(`/tours/${studio.tour.id}?section=options-overview`);
        return;
      }

      router.refresh();
    },
    [handleFocusSection, requiresFirstOption, router, studio.tour.id]
  );
  const handleDismissOnboarding = useCallback(() => {
    setOnboardingActive(false);
    router.replace(`/tours/${studio.tour.id}`);
  }, [router, studio.tour.id]);
  const handleOnboardingStep = useCallback(
    (step: OnboardingStep) => {
      if (step === 'option') {
        handleFocusSection('options-overview');
        setPreviewOpen(false);
        setDrawerState(requiresFirstOption ? 'create' : 'list');
        return;
      }
      setDrawerState('closed');
      if (step === 'media') {
        handleFocusSection('media');
        return;
      }
      if (step === 'pricing') {
        handleFocusSection('options-overview');
        return;
      }
      handleFocusSection('basics');
    },
    [handleFocusSection, requiresFirstOption]
  );

  const onboardingProgress = useMemo(() => {
    const activeOptions = studio.options.filter(
      (option) => option.status.toLowerCase() !== 'inactive'
    );
    const hasFirstOption = activeOptions.length > 0;
    const hasHeroMedia = Boolean(studio.heroImage && studio.heroImage.trim().length > 0);
    const hasSellablePricedOption = activeOptions.some((option) => option.price > 0);
    const hasSellableSchedule = activeOptions.some(
      (option) => option.scheduleSummary !== 'Schedule needed'
    );
    const pricingPostureComplete =
      hasFirstOption && hasHeroMedia && hasSellablePricedOption && hasSellableSchedule;

    const currentStep: OnboardingStep = !hasFirstOption
      ? 'option'
      : !hasHeroMedia
        ? 'media'
        : !pricingPostureComplete
          ? 'pricing'
          : 'studio';

    return {
      hasFirstOption,
      hasHeroMedia,
      pricingPostureComplete,
      currentStep,
    };
  }, [studio.options, studio.heroImage]);
  const activeOnboardingStep = onboardingActive ? onboardingProgress.currentStep : onboardingStep;

  useEffect(() => {
    if (!onboardingActive) {
      return;
    }

    queueMicrotask(() => {
      handleOnboardingStep(onboardingProgress.currentStep);
    });
  }, [onboardingActive, onboardingProgress.currentStep, handleOnboardingStep]);

  const drawerOpen = drawerState !== 'closed';
  const drawerInitialOptionId = drawerState === 'list' ? null : drawerState;
  const visibleCards = useMemo(
    () =>
      showPhase3Nav
        ? SECTION_CARDS.filter((card) => TAB_OVERVIEW_IDS[activeTab].includes(card.overviewId))
        : SECTION_CARDS,
    [activeTab, showPhase3Nav]
  );
  const tabAlerts = useMemo(() => {
    const alerts: Partial<Record<TourStudioTabId, { blockers: number; warnings: number }>> = {};

    (Object.keys(TAB_OVERVIEW_IDS) as TourStudioTabId[]).forEach((tabId) => {
      const tabCards = SECTION_CARDS.filter((card) =>
        TAB_OVERVIEW_IDS[tabId].includes(card.overviewId)
      );
      alerts[tabId] = tabCards.reduce(
        (acc, card) => {
          const state = card.getCompletionState(studio);
          const warnings = card.getWarnings(studio).length;
          if (state === 'blocked') acc.blockers += 1;
          if (warnings > 0 || state === 'watch') acc.warnings += 1;
          return acc;
        },
        { blockers: 0, warnings: 0 }
      );
    });

    return alerts;
  }, [studio]);

  return (
    <div className="ts-workspace">
      <WorkspaceHeader
        studio={studio}
        onFocusSection={handleFocusSection}
        onOpenPreview={handleOpenPreview}
        onOpenOptions={handleOpenOptions}
      />

      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus} ts-release-alert`}>
          {releaseFeedbackMessage}
        </p>
      )}

      {onboardingActive && (
        <section className="cp-panel ts-onboarding-strip" aria-label="New tour onboarding">
          <div className="ts-onboarding-head">
            <div>
              <span className="panel-kicker">Guided handoff</span>
              <h2>New draft created. Complete the remaining setup in Tour Studio.</h2>
            </div>
            <button
              type="button"
              className="control-secondary-link"
              onClick={handleDismissOnboarding}
              disabled={!onboardingProgress.hasFirstOption}
            >
              {onboardingProgress.hasFirstOption ? 'Exit onboarding' : 'Create first option first'}
            </button>
          </div>
          <ol className="ts-onboarding-steps">
            {(
              [
                {
                  id: 'option' as const,
                  index: 3,
                  label: 'Create first option',
                  hint: 'Open Option Studio drawer and define a sellable default option.',
                  done: onboardingProgress.hasFirstOption,
                },
                {
                  id: 'media' as const,
                  index: 4,
                  label: 'Add first media',
                  hint: 'Set a hero image and initial gallery so storefront preview is usable.',
                  done: onboardingProgress.hasHeroMedia,
                },
                {
                  id: 'pricing' as const,
                  index: 5,
                  label: 'Confirm pricing and availability posture',
                  hint: 'Validate price bands, schedule readiness, and reservation notes.',
                  done: onboardingProgress.pricingPostureComplete,
                },
                {
                  id: 'studio' as const,
                  index: 6,
                  label: 'Enter full studio workflow',
                  hint: 'Continue with itinerary, logistics, quality checks, and publish decisions.',
                  done: onboardingProgress.currentStep === 'studio',
                },
              ] as const
            ).map((step) => (
              <li
                key={step.id}
                className="ts-onboarding-step"
                data-active={activeOnboardingStep === step.id ? 'true' : undefined}
                data-done={step.done ? 'true' : undefined}
              >
                <span className="ts-onboarding-step-num">{step.done ? '✓' : step.index}</span>
                <div className="ts-onboarding-step-body">
                  <strong>{step.label}</strong>
                  <span>{step.hint}</span>
                </div>
                <button
                  type="button"
                  className="ts-section-action-link"
                  onClick={() => handleOnboardingStep(step.id)}
                >
                  {step.done ? 'Review' : 'Open'}
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {showPhase3Nav ? (
        <TourStudioTabNav
          activeTab={activeTab}
          focusedSection={focusedSection}
          visibleCards={visibleCards}
          tabAlerts={tabAlerts}
          onTabChange={handleTabChange}
          onSectionChange={handleFocusSection}
        />
      ) : null}

      <div className="ts-body">
        <main className="ts-overview">
          <TourStudioEditorForm
            studio={studio}
            mediaAssets={mediaAssets}
            requestedSection={focusedSection}
            showInternalHeader={false}
            showInternalSectionNav={false}
            onSectionChange={setFocusedSection}
            onDirtyChange={setEditorDirty}
            onOpenOptions={(optionId) =>
              optionId ? handleOpenOption(optionId) : handleOpenOptions()
            }
          />

          <section className="ts-options-inline">
            <div className="ts-options-inline-head">
              <span className="ts-section-card-kicker">Options</span>
              <h3>Sellable options ({studio.options.length})</h3>
              <button type="button" className="ts-section-action-link" onClick={handleOpenOptions}>
                Open options drawer
              </button>
            </div>

            {studio.options.length === 0 ? (
              <div className="ts-drawer-empty">
                <strong>No options yet</strong>
                <p>Create the first sellable option so this tour can be booked.</p>
                <button type="button" className="control-primary-link" onClick={handleOpenOptions}>
                  Create first option
                </button>
              </div>
            ) : (
              <div className="studio-card-grid">
                {studio.options.map((option) => (
                  <article key={option.id} className="option-summary-card">
                    <div className="option-summary-head">
                      <div>
                        <strong>{option.title}</strong>
                        {option.variantLabel ? <span>{option.variantLabel}</span> : null}
                        <span>Status: {option.status}</span>
                        <span>
                          {option.isDefault ? 'Default' : 'Not default'}
                          {option.isPopular ? ' · Popular' : ''}
                        </span>
                      </div>
                      <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
                    </div>
                    <div className="option-summary-facts">
                      <span>{option.priceLabel}</span>
                      <span>Pricing basis: {formatPricingBasisLabel(option.pricingType)}</span>
                      <span>{option.scheduleSummary}</span>
                      <span>
                        {option.timeSlots.length > 0
                          ? `${option.timeSlots.length} time slot${option.timeSlots.length === 1 ? '' : 's'}`
                          : 'No time slots configured'}
                      </span>
                      <span>{option.cancellationSummary}</span>
                    </div>
                    <div className="option-summary-facts">
                      <span>{option.languageSummary}</span>
                      <span>{option.meetingSummary}</span>
                      <span>
                        {option.availabilityNote?.trim().length
                          ? option.availabilityNote
                          : 'No availability note'}
                      </span>
                    </div>
                    <div className="option-summary-actions">
                      {option.isDefault && (
                        <span className="ts-option-badge ts-option-badge-default">Default</span>
                      )}
                      {option.isPopular && (
                        <span className="ts-option-badge ts-option-badge-popular">Popular</span>
                      )}
                      <button
                        type="button"
                        className="control-secondary-link option-edit-link"
                        onClick={() => handleOpenOption(option.id)}
                      >
                        Edit option
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>

        <RightRail
          studio={studio}
          onFocusSection={handleFocusSection}
          onOpenPreview={handleOpenPreview}
          onOpenOptions={handleOpenOptions}
        />
      </div>

      {previewOpen && (
        <PreviewDialog
          studio={studio}
          stale={editorDirty}
          onFocusSection={handleFocusSection}
          onOpenOptions={handleOpenOptions}
          onClose={handleClosePreview}
        />
      )}
      {drawerOpen && (
        <OptionStudioDrawer
          studio={studio}
          initialOptionId={drawerInitialOptionId}
          onClose={handleCloseDrawer}
          onAfterSave={handleAfterOptionSave}
        />
      )}
    </div>
  );
}
