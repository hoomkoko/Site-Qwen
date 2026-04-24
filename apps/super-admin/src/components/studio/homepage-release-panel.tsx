'use client';

import { useActionState, useMemo, useState } from 'react';

import type { HomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';
import { formatSeaLandDateTime } from '@/lib/format-helpers';
import {
  type HomepageMutationState,
  publishHomepageAction,
  rollbackHomepageVersionAction,
} from '@/app/(protected)/homepage/actions';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: HomepageMutationState = {
  status: 'idle',
  message: '',
};

export function HomepageReleasePanel({
  workspace,
  showScheduler = true,
}: {
  workspace: HomepageMerchandisingWorkspace;
  showScheduler?: boolean;
}) {
  const [publishState, publishAction] = useActionState(publishHomepageAction, initialState);
  const [rollbackState, rollbackAction] = useActionState(
    rollbackHomepageVersionAction,
    initialState
  );
  const [scheduleAt, setScheduleAt] = useState('');
  const [scheduledLocales, setScheduledLocales] = useState<string[]>(['Default']);
  const [scheduledDevice, setScheduledDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [scheduledReleaseLabel, setScheduledReleaseLabel] = useState<string | null>(null);

  const scheduleSummary = useMemo(() => {
    if (!scheduledReleaseLabel) {
      return null;
    }

    return `${scheduledReleaseLabel} · ${scheduledDevice} parity · ${scheduledLocales.join(', ')}`;
  }, [scheduledDevice, scheduledLocales, scheduledReleaseLabel]);

  function toggleLocale(locale: string) {
    setScheduledLocales((current) =>
      current.includes(locale) ? current.filter((entry) => entry !== locale) : [...current, locale]
    );
  }

  function queueReleasePlan() {
    if (!scheduleAt) {
      setScheduledReleaseLabel('Choose a schedule window first');
      return;
    }

    const date = new Date(scheduleAt);
    setScheduledReleaseLabel(
      Number.isNaN(date.getTime()) ? scheduleAt : formatSeaLandDateTime(date)
    );
  }

  return (
    <>
      {showScheduler ? (
        <section className="cp-panel studio-section">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Scheduled release</span>
              <h2>Release planner</h2>
            </div>
          </div>

          <p className="inspector-copy">
            Stage the next homepage push with device parity and locale scope before the final
            publish call goes out.
          </p>

          <div className="studio-form-grid">
            <label className="field field-span-full">
              <span>Release window</span>
              <input
                type="datetime-local"
                value={scheduleAt}
                onChange={(event) => setScheduleAt(event.target.value)}
              />
            </label>

            <div className="field field-span-full">
              <span className="inspector-label">Preview device</span>
              <div className="homepage-schedule-chip-row">
                {(['desktop', 'mobile'] as const).map((device) => (
                  <button
                    key={device}
                    type="button"
                    className="homepage-schedule-chip"
                    data-active={scheduledDevice === device ? 'true' : undefined}
                    onClick={() => setScheduledDevice(device)}
                  >
                    {device}
                  </button>
                ))}
              </div>
            </div>

            <div className="field field-span-full">
              <span className="inspector-label">Locale scope</span>
              <div className="homepage-schedule-chip-row">
                {['Default', 'en-GB', 'tr-TR'].map((locale) => (
                  <button
                    key={locale}
                    type="button"
                    className="homepage-schedule-chip"
                    data-active={scheduledLocales.includes(locale) ? 'true' : undefined}
                    onClick={() => toggleLocale(locale)}
                  >
                    {locale}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="inspector-actions">
            <button type="button" className="control-secondary-link" onClick={queueReleasePlan}>
              Queue scheduled release
            </button>
          </div>

          {scheduleSummary ? <p className="homepage-schedule-summary">{scheduleSummary}</p> : null}
        </section>
      ) : null}

      <section className="cp-panel studio-section">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Publish control</span>
            <h2>Publish decision</h2>
          </div>
        </div>

        <p className="inspector-copy">
          Publish remains available even when warnings remain. Use the readiness rail to understand
          what still needs attention before or after release.
        </p>

        <div className="inspector-actions">
          <a
            href={workspace.previewUrls.draft}
            target="_blank"
            rel="noreferrer"
            className="panel-link"
          >
            Open draft preview
          </a>
          <a
            href={workspace.previewUrls.live}
            target="_blank"
            rel="noreferrer"
            className="panel-link"
          >
            Open live preview
          </a>
        </div>

        {publishState.status !== 'idle' ? (
          <p className={`form-alert form-alert-${publishState.status}`}>{publishState.message}</p>
        ) : null}

        <form action={publishAction} className="inline-form">
          <StudioSubmitButton idleLabel="Publish homepage" pendingLabel="Publishing..." />
        </form>
      </section>

      <section className="cp-panel studio-section">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Versions</span>
            <h2>Rollback history</h2>
          </div>
        </div>

        <p className="inspector-copy">
          Use version history for controlled rollback when homepage merchandising goes off plan.
        </p>

        {rollbackState.status !== 'idle' ? (
          <p className={`form-alert form-alert-${rollbackState.status}`}>{rollbackState.message}</p>
        ) : null}

        <div className="version-list">
          {(workspace.homepage.versions ?? []).map((version) => {
            const changedSections = Array.isArray(version.changeSummary?.changedSections)
              ? version.changeSummary?.changedSections
              : [];

            return (
              <div key={version.id} className="version-row">
                <div className="version-row-copy">
                  <strong>Version {version.versionNumber}</strong>
                  <span>
                    {version.status} · {formatSeaLandDateTime(version.publishedAt)}
                  </span>
                  <small>
                    {version.createdByEmail || 'SeaLand staff'} ·{' '}
                    {changedSections.length
                      ? changedSections.join(', ')
                      : 'No change summary available'}
                  </small>
                </div>

                <form action={rollbackAction} className="inline-form">
                  <input type="hidden" name="versionId" value={version.id} />
                  <StudioSubmitButton
                    idleLabel={`Rollback to v${version.versionNumber}`}
                    pendingLabel="Rolling back..."
                  />
                </form>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
