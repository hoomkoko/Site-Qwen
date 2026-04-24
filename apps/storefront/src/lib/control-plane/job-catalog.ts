export type AdminJobKey =
  | 'sync-rates'
  | 'sync-reviews'
  | 'process-emails'
  | 'process-catalog-releases';

export type AdminJobDefinition = {
  key: AdminJobKey;
  label: string;
  description: string;
  endpoint: string;
};

export const adminJobCatalog: readonly AdminJobDefinition[] = [
  {
    key: 'sync-rates',
    label: 'Sync Exchange Rates',
    description: 'Pull the latest exchange rates from the configured provider.',
    endpoint: '/api/admin/sync-rates',
  },
  {
    key: 'sync-reviews',
    label: 'Sync External Reviews',
    description: 'Refresh the external review snapshot used by moderation and trust modules.',
    endpoint: '/api/admin/sync-external-reviews',
  },
  {
    key: 'process-emails',
    label: 'Process Email Queue',
    description: 'Process scheduled emails and abandoned cart reminders in the current queue.',
    endpoint: '/api/admin/process-emails',
  },
  {
    key: 'process-catalog-releases',
    label: 'Process Catalog Releases',
    description:
      'Apply due scheduled tour releases to live catalog snapshots and record publish history.',
    endpoint: '/api/admin/process-catalog-releases',
  },
] as const;

export function getAdminJobDefinition(jobKey: string) {
  return adminJobCatalog.find((job) => job.key === jobKey) ?? null;
}
