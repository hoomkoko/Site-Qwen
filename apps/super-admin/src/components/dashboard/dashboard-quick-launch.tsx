import Link from 'next/link';

import type { StaffRole } from '@/components/shell/super-admin-route-inventory';

interface QuickAction {
  key: string;
  href: string;
  label: string;
  description: string;
  icon: string;
}

const ALL_QUICK_ACTIONS: (QuickAction & { roles: readonly StaffRole[] })[] = [
  {
    key: 'bookings',
    href: '/bookings?issueState=actionable',
    label: 'Booking issues',
    description: 'Review and resolve records blocked in operations.',
    icon: 'BK',
    roles: ['super_admin', 'booking_operations', 'finance_reporting', 'support_content'],
  },
  {
    key: 'reviews',
    href: '/reviews',
    label: 'Moderate reviews',
    description: 'Approve or reject the pending guest submissions.',
    icon: 'RV',
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'tour',
    href: '/tours/new',
    label: 'Create tour',
    description: 'Open the guided setup flow for a new catalog item.',
    icon: 'TR',
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'homepage',
    href: '/homepage',
    label: 'Homepage editor',
    description: 'Review draft merchandising before storefront publish.',
    icon: 'HP',
    roles: ['super_admin', 'catalog_manager'],
  },
];

export function DashboardQuickLaunch({ role }: { role: StaffRole }) {
  const actions = ALL_QUICK_ACTIONS.filter((action) => action.roles.includes(role)).slice(0, 4);

  return (
    <section className="ds-quick-launch" aria-label="Quick actions">
      <div className="ds-quick-launch-header">
        <div>
          <h2>Quick actions</h2>
          <p className="ds-section-subtle">
            Jump directly into the highest-frequency operator flows.
          </p>
        </div>
      </div>

      <div className="ds-quick-launch-list">
        {actions.map((action) => (
          <Link key={action.key} href={action.href} className="ds-quick-launch-row">
            <span className="ds-quick-launch-icon" aria-hidden="true">
              {action.icon}
            </span>
            <div className="ds-quick-launch-content">
              <strong>{action.label}</strong>
              <span>{action.description}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
