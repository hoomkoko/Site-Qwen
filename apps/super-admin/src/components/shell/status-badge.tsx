import type { ReactNode } from 'react';

export function StatusBadge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="status-badge" data-tone={tone}>
      {children}
    </span>
  );
}
