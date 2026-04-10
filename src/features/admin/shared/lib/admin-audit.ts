import type { AdminAuditLog } from '@/lib/api-client';

function readMetadataRecord(metadata: unknown) {
  return metadata && typeof metadata === 'object'
    ? (metadata as Record<string, unknown>)
    : undefined;
}

function toRecord(value: unknown) {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}

export function extractAuditDiffPayload(log: Pick<AdminAuditLog, 'metadata'>) {
  const metadata = readMetadataRecord(log.metadata);

  if (!metadata) {
    return { before: undefined, after: undefined };
  }

  if (metadata.before || metadata.after) {
    return {
      before: toRecord(metadata.before),
      after: toRecord(metadata.after),
    };
  }

  if ('oldRole' in metadata || 'newRole' in metadata) {
    return {
      before: { role: metadata.oldRole },
      after: { role: metadata.newRole },
    };
  }

  return {
    before: {},
    after: metadata,
  };
}

export function formatAdminAuditActionLabel(action: string) {
  return action
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}

export function getAdminAuditSeverityTone(action: string) {
  if (action.includes('DELETE') || action.includes('FAILED')) {
    return 'border-rose-200 bg-rose-50 text-rose-700';
  }

  if (action.includes('UPDATE') || action.includes('PUBLISH') || action.includes('ROLLBACK')) {
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  if (action.includes('CREATE') || action.includes('SAVE')) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  return 'border-slate-200 bg-slate-100 text-slate-700';
}
