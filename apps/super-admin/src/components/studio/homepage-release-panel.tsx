'use client';

import { useActionState } from 'react';

import type { HomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';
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

export function HomepageReleasePanel({ workspace }: { workspace: HomepageMerchandisingWorkspace }) {
  const [publishState, publishAction] = useActionState(publishHomepageAction, initialState);
  const [rollbackState, rollbackAction] = useActionState(
    rollbackHomepageVersionAction,
    initialState
  );

  return (
    <>
      <section className="workspace-panel studio-section">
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

      <section className="workspace-panel studio-section">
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
                    {version.status} · {new Date(version.publishedAt).toLocaleString('en-GB')}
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
