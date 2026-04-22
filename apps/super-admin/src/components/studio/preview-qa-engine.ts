import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

type PreviewQaSeverity = 'blocker' | 'warning' | 'info';

type PreviewQaAction =
  | { type: 'focus-section'; section: string; label: string }
  | { type: 'open-route'; href: string; label: string };

interface PreviewQaItem {
  text: string;
  severity: PreviewQaSeverity;
  action: PreviewQaAction;
}

interface PreviewQaReport {
  issues: PreviewQaItem[];
  contradictions: PreviewQaItem[];
  blockers: PreviewQaItem[];
  contentScore: {
    ratio: number;
    band: 'poor' | 'watch' | 'good' | 'excellent';
  };
}

function scoreBand(ratio: number): PreviewQaReport['contentScore']['band'] {
  if (ratio >= 90) return 'excellent';
  if (ratio >= 75) return 'good';
  if (ratio >= 50) return 'watch';
  return 'poor';
}

export function analyzePreviewQa(studio: SuperAdminTourStudio): PreviewQaReport {
  const issues: PreviewQaItem[] = [];
  const contradictions: PreviewQaItem[] = [];

  if (!studio.tour.title.trim()) {
    issues.push({
      text: 'Product title is missing.',
      severity: 'blocker',
      action: { type: 'focus-section', section: 'main-information', label: 'Edit title' },
    });
  }

  if (!studio.description?.trim()) {
    issues.push({
      text: 'Product description is missing.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'main-information', label: 'Edit description' },
    });
  }

  if (!studio.heroImage && studio.gallery.length === 0) {
    issues.push({
      text: 'No product photos are configured.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'photos', label: 'Add photos' },
    });
  }

  if (studio.options.length === 0) {
    issues.push({
      text: 'No option is available for booking.',
      severity: 'blocker',
      action: { type: 'focus-section', section: 'options', label: 'Add option' },
    });
  }

  if (studio.options.length > 0 && !studio.options.some((option) => option.isDefault)) {
    issues.push({
      text: 'No default option is selected.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'options', label: 'Review options' },
    });
  }

  if (studio.includes.length === 0) {
    issues.push({
      text: 'Inclusions are not configured.',
      severity: 'info',
      action: { type: 'focus-section', section: 'inclusions', label: 'Add inclusions' },
    });
  }

  if (studio.meetingPointsCount === 0 && !studio.pickupSummary) {
    issues.push({
      text: 'Meeting point or pickup details are not configured.',
      severity: 'warning',
      action: { type: 'focus-section', section: 'options', label: 'Review logistics' },
    });
  }

  const completedSignals = [
    Boolean(studio.tour.title.trim()),
    Boolean(studio.description?.trim()),
    Boolean(studio.heroImage || studio.gallery.length > 0),
    studio.highlights.length > 0,
    studio.includes.length > 0,
    studio.itineraryStops.length > 0,
    studio.options.length > 0,
    studio.options.some((option) => option.isDefault),
    studio.meetingPointsCount > 0 || Boolean(studio.pickupSummary),
    studio.guideLanguages.length > 0,
  ].filter(Boolean).length;

  const ratio = Math.round((completedSignals / 10) * 100);
  const blockers = issues.filter((issue) => issue.severity === 'blocker');

  return {
    issues,
    contradictions,
    blockers,
    contentScore: {
      ratio,
      band: scoreBand(ratio),
    },
  };
}
