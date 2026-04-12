'use client';

import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/shell/status-badge';

type EditableEntityType = 'Tour' | 'TourOption';

interface EditorSessionSummary {
  entityType: EditableEntityType;
  entityId: string;
  leaseSeconds: number;
  lockState: 'clear' | 'owned' | 'conflict';
  hasConflict: boolean;
  advisoryLockHolder: {
    id: string;
    userId: string;
    userEmail?: string | null;
    userName?: string | null;
    lastHeartbeatAt: string;
    leaseExpiresAt: string;
    isCurrentUser: boolean;
  } | null;
  currentSession: {
    id: string;
    leaseExpiresAt: string;
    lastHeartbeatAt: string;
  } | null;
  activeEditors: Array<{
    id: string;
    userId: string;
    userEmail?: string | null;
    userName?: string | null;
    lastHeartbeatAt: string;
    leaseExpiresAt: string;
    isCurrentUser: boolean;
  }>;
}

function formatEditorName(editor: EditorSessionSummary['activeEditors'][number]) {
  return editor.userName || editor.userEmail || 'SeaLand editor';
}

export function EditorSessionPresence({
  entityType,
  entityId,
  entityLabel,
}: {
  entityType: EditableEntityType;
  entityId: string;
  entityLabel: string;
}) {
  const [summary, setSummary] = useState<EditorSessionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeNames = useMemo(
    () => (summary ? summary.activeEditors.map((editor) => formatEditorName(editor)) : []),
    [summary]
  );

  useEffect(() => {
    if (!entityId) {
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    const syncLease = async () => {
      try {
        const response = await fetch('/api/editor-sessions', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            entityType,
            entityId,
            metadata: {
              surface: 'super-admin',
              entityLabel,
            },
          }),
          cache: 'no-store',
          signal: controller.signal,
        });

        const payload = (await response.json()) as EditorSessionSummary | { error?: string };
        if (!response.ok) {
          throw new Error(
            typeof payload === 'object' && payload && 'error' in payload && payload.error
              ? payload.error
              : 'Presence check failed.'
          );
        }

        if (isMounted) {
          setSummary(payload as EditorSessionSummary);
          setError(null);
        }
      } catch (leaseError) {
        if (!isMounted || controller.signal.aborted) {
          return;
        }

        setError(leaseError instanceof Error ? leaseError.message : 'Presence check failed.');
      }
    };

    const releaseLease = () => {
      const payload = JSON.stringify({ entityType, entityId });
      void fetch('/api/editor-sessions', {
        method: 'DELETE',
        headers: {
          'content-type': 'application/json',
        },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    };

    void syncLease();
    const interval = window.setInterval(syncLease, 45_000);
    window.addEventListener('beforeunload', releaseLease);

    return () => {
      isMounted = false;
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', releaseLease);
      releaseLease();
    };
  }, [entityId, entityLabel, entityType]);

  const tone = error !== null ? 'watch' : summary?.lockState === 'conflict' ? 'blocked' : 'ready';

  return (
    <section className="workspace-panel studio-section">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Editor presence</span>
          <h2>Advisory lock and live collaborators</h2>
        </div>
        <StatusBadge tone={tone}>
          {error
            ? 'Presence offline'
            : summary?.lockState === 'conflict'
              ? 'Conflict'
              : summary?.lockState === 'owned'
                ? 'You hold lock'
                : 'Open'}
        </StatusBadge>
      </div>

      <p className="inspector-copy">
        {error
          ? error
          : summary?.lockState === 'conflict'
            ? `Another editor is already active on ${entityLabel}. Saving still works, but coordinate before publishing.`
            : summary?.lockState === 'owned'
              ? `You currently hold the advisory lock for ${entityLabel}.`
              : `No other active editors are holding the advisory lock for ${entityLabel}.`}
      </p>

      <div className="studio-fact-grid">
        <div>
          <span>Active editors</span>
          <strong>{summary?.activeEditors.length ?? 0}</strong>
        </div>
        <div>
          <span>Lock holder</span>
          <strong>
            {summary?.advisoryLockHolder ? formatEditorName(summary.advisoryLockHolder) : 'Nobody'}
          </strong>
        </div>
        <div>
          <span>Lease window</span>
          <strong>{summary ? `${summary.leaseSeconds}s` : 'Pending'}</strong>
        </div>
        <div>
          <span>Your session</span>
          <strong>{summary?.currentSession ? 'Heartbeat active' : 'Not claimed'}</strong>
        </div>
      </div>

      <div className="pill-row">
        {activeNames.length ? (
          activeNames.map((name) => (
            <span key={name} className="filter-pill">
              {name}
            </span>
          ))
        ) : (
          <span className="filter-pill">No other editors detected</span>
        )}
      </div>
    </section>
  );
}
