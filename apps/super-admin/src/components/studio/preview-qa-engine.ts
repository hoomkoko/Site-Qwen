import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import type { FormSection } from './tour-studio-section-cards';

export type PreviewSurface = 'listing' | 'pdp' | 'cart' | 'checkout' | 'compare';

export type QaIssueSeverity = 'blocker' | 'warning' | 'info';

type QaIssueAction =
  | { type: 'focus-section'; section: FormSection; label: string }
  | { type: 'open-options'; label: string };

export interface PreviewQaIssue {
  id: string;
  text: string;
  severity: QaIssueSeverity;
  action: QaIssueAction;
  surfaces: PreviewSurface[];
}

function hasSellableOption(studio: SuperAdminTourStudio) {
  return studio.options.some(
    (option) => option.status.toLowerCase() !== 'inactive' && option.price > 0
  );
}

function hasDifferentiatedOptions(studio: SuperAdminTourStudio) {
  if (studio.options.length < 2) return false;
  const normalized = studio.options
    .map((option) => option.summaryBullets.join(' ').trim().toLowerCase())
    .filter(Boolean);
  return new Set(normalized).size > 1;
}

export function derivePreviewQaIssues(studio: SuperAdminTourStudio): PreviewQaIssue[] {
  const issues: PreviewQaIssue[] = [];

  if (!studio.heroImage) {
    issues.push({
      id: 'hero-missing',
      text: 'Hero image is missing, so listing and PDP previews will not represent real output.',
      severity: 'blocker',
      action: { type: 'focus-section', section: 'media', label: 'Fix media' },
      surfaces: ['listing', 'pdp', 'cart', 'checkout'],
    });
  }

  if (studio.gallery.length < 3) {
    issues.push({
      id: 'gallery-thin',
      text: 'Gallery has fewer than 3 images; PDP quality may appear incomplete.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'media', label: 'Improve gallery' },
      surfaces: ['pdp'],
    });
  }

  if (!studio.subtitle) {
    issues.push({
      id: 'subtitle-missing',
      text: 'Subtitle is empty, so listing cards lose supporting conversion copy.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'basics', label: 'Fix basics' },
      surfaces: ['listing', 'pdp'],
    });
  }

  if (!studio.options.length) {
    issues.push({
      id: 'no-options',
      text: 'No options are configured. Cart, checkout, and compare previews are blocked.',
      severity: 'blocker',
      action: { type: 'open-options', label: 'Open options' },
      surfaces: ['cart', 'checkout', 'compare'],
    });
  } else {
    if (!studio.options.some((option) => option.isDefault)) {
      issues.push({
        id: 'default-option-missing',
        text: 'No default option is assigned, creating ambiguous preview selection.',
        severity: 'blocker',
        action: { type: 'open-options', label: 'Set default option' },
        surfaces: ['listing', 'pdp', 'cart', 'checkout'],
      });
    }

    if (!hasSellableOption(studio)) {
      issues.push({
        id: 'no-sellable-option',
        text: 'At least one active option with price is required for reliable checkout preview.',
        severity: 'blocker',
        action: { type: 'open-options', label: 'Fix option pricing' },
        surfaces: ['cart', 'checkout'],
      });
    }

    if (studio.options.length > 1 && !hasDifferentiatedOptions(studio)) {
      issues.push({
        id: 'option-diff-thin',
        text: 'Options are not clearly differentiated; compare preview may not help operators.',
        severity: 'warning',
        action: { type: 'open-options', label: 'Improve option summaries' },
        surfaces: ['compare'],
      });
    }
  }

  if (studio.meetingPointsCount === 0) {
    issues.push({
      id: 'meeting-missing',
      text: 'No meeting point configured; checkout logistics summary will be incomplete.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'meeting-point', label: 'Fix logistics' },
      surfaces: ['checkout'],
    });
  }

  if (studio.itineraryStops.length === 0) {
    issues.push({
      id: 'itinerary-missing',
      text: 'No itinerary stops configured; PDP experience section may feel empty.',
      severity: 'info',
      action: { type: 'focus-section', section: 'itinerary', label: 'Add itinerary' },
      surfaces: ['pdp'],
    });
  }

  if (studio.options.some((option) => option.summaryBullets.length === 0)) {
    issues.push({
      id: 'option-bullets-missing',
      text: 'One or more options are missing summary bullets used by listing/compare context.',
      severity: 'warning',
      action: { type: 'open-options', label: 'Improve option copy' },
      surfaces: ['listing', 'compare'],
    });
  }

  return issues;
}
