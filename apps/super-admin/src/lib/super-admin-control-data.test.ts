import { describe, expect, it } from 'vitest';

import { resolveSuperAdminMigrationFlags } from './super-admin-control-data';

describe('resolveSuperAdminMigrationFlags', () => {
  it('defaults every phase 3 rollout flag on', () => {
    expect(resolveSuperAdminMigrationFlags({})).toEqual({
      tourStudioPhase3Nav: true,
      taxonomySplitPane: true,
      homepagePreviewConsole: true,
      homepageSchedulerConsole: true,
      reportingOperatingReview: true,
    });
  });

  it('respects explicit env overrides', () => {
    expect(
      resolveSuperAdminMigrationFlags({
        SUPER_ADMIN_PHASE3_TOUR_STUDIO_NAV: 'false',
        SUPER_ADMIN_PHASE3_TAXONOMY_SPLIT_PANE: '0',
        SUPER_ADMIN_PHASE3_HOMEPAGE_PREVIEW: 'no',
        SUPER_ADMIN_PHASE3_HOMEPAGE_SCHEDULER: 'off',
        SUPER_ADMIN_PHASE3_REPORTING_OPERATING_REVIEW: 'true',
      })
    ).toEqual({
      tourStudioPhase3Nav: false,
      taxonomySplitPane: false,
      homepagePreviewConsole: false,
      homepageSchedulerConsole: false,
      reportingOperatingReview: true,
    });
  });
});
