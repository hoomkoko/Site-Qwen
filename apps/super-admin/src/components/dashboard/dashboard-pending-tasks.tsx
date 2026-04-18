import Link from 'next/link';

import { SeverityBadge } from '@/components/workspace/control-plane-primitives';
import type { DashboardTaskOrderInput } from '@/lib/super-admin-dashboard-logic';

export interface PendingTaskRow extends DashboardTaskOrderInput {
  title: string;
  category: string;
  status: string;
  owner: string;
  context: string;
  ageLabel: string;
  href: string;
  severity: 'blocker' | 'warning' | 'info';
}

export function DashboardPendingTasks({
  tasks,
  maxRows = 15,
}: {
  tasks: PendingTaskRow[];
  maxRows?: number;
}) {
  if (tasks.length === 0) {
    return (
      <section className="ds-pending-tasks" aria-label="Pending tasks">
        <div className="ds-pending-tasks-header">
          <h2>Pending tasks</h2>
        </div>
        <p className="ds-pending-tasks-empty">Operational queue is clear.</p>
      </section>
    );
  }

  return (
    <section className="ds-pending-tasks" aria-label="Pending tasks">
      <div className="ds-pending-tasks-header">
        <h2>Pending tasks ({tasks.length})</h2>
        <Link href="/bookings" className="panel-link">
          Open bookings queue
        </Link>
      </div>
      <div className="data-table-wrapper">
        <table className="data-table ds-pending-table" aria-label="Pending tasks queue">
          <caption className="sr-only">Pending tasks queue table</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                P
              </th>
              <th scope="col" style={{ width: 130 }}>
                Type
              </th>
              <th scope="col">Item</th>
              <th scope="col" style={{ width: 140 }}>
                Status
              </th>
              <th scope="col" style={{ width: 110 }}>
                Owner
              </th>
              <th scope="col" style={{ width: 56 }}>
                Age
              </th>
              <th scope="col" style={{ width: 60 }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.slice(0, maxRows).map((task) => (
              <tr key={task.id}>
                <td>
                  <span className="ds-table-meta">P{task.priority}</span>
                </td>
                <td>
                  <span className="ds-table-title">{task.category}</span>
                </td>
                <td>
                  <div>
                    <strong>{task.title}</strong>
                    <span className="ds-table-meta">{task.context}</span>
                  </div>
                </td>
                <td>
                  <SeverityBadge severity={task.severity}>{task.status}</SeverityBadge>
                </td>
                <td>
                  <span className="ds-table-meta">{task.owner}</span>
                </td>
                <td>
                  <span className="ds-table-meta">{task.ageLabel}</span>
                </td>
                <td>
                  <Link href={task.href} className="control-secondary-link">
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
