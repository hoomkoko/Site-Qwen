import type { ComponentType } from 'react';
import { Mail, RefreshCw, Rocket, Star } from 'lucide-react';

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
  icon: ComponentType<{ className?: string }>;
};

export const adminJobCatalog: readonly AdminJobDefinition[] = [
  {
    key: 'sync-rates',
    label: 'Sync Exchange Rates',
    description: 'Pull the latest exchange rates from the configured provider.',
    endpoint: '/api/admin/sync-rates',
    icon: RefreshCw,
  },
  {
    key: 'sync-reviews',
    label: 'Sync External Reviews',
    description: 'Refresh the external review snapshot used by moderation and trust modules.',
    endpoint: '/api/admin/sync-external-reviews',
    icon: Star,
  },
  {
    key: 'process-emails',
    label: 'Process Email Queue',
    description: 'Process scheduled emails and abandoned cart reminders in the current queue.',
    endpoint: '/api/admin/process-emails',
    icon: Mail,
  },
  {
    key: 'process-catalog-releases',
    label: 'Process Catalog Releases',
    description:
      'Apply due scheduled tour releases to live catalog snapshots and record publish history.',
    endpoint: '/api/admin/process-catalog-releases',
    icon: Rocket,
  },
] as const;

export function getAdminJobDefinition(jobKey: string) {
  return adminJobCatalog.find((job) => job.key === jobKey) ?? null;
}
