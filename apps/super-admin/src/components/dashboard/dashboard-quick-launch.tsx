'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  LayoutTemplate,
  MessageSquareCheck,
  PlusCircle,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';

import type { StaffRole } from '@/components/shell/super-admin-route-inventory';

interface QuickAction {
  key: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const ALL_QUICK_ACTIONS: (QuickAction & { roles: readonly StaffRole[] })[] = [
  {
    key: 'bookings',
    href: '/bookings?issueState=actionable',
    label: 'Review booking issues',
    description: 'Review and resolve records blocked in operations.',
    icon: AlertTriangle,
    roles: ['super_admin', 'booking_operations', 'finance_reporting', 'support_content'],
  },
  {
    key: 'reviews',
    href: '/reviews',
    label: 'Moderate reviews',
    description: 'Approve or reject the pending guest submissions.',
    icon: MessageSquareCheck,
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'tour',
    href: '/tours/new',
    label: 'Create tour',
    description: 'Open the guided setup flow for a new catalog item.',
    icon: PlusCircle,
    roles: ['super_admin', 'catalog_manager', 'support_content'],
  },
  {
    key: 'homepage',
    href: '/homepage',
    label: 'Open homepage editor',
    description: 'Review draft merchandising before storefront publish.',
    icon: LayoutTemplate,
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

      <motion.div
        className="ds-quick-launch-list"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.045 } },
        }}
      >
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <motion.div
              key={action.key}
              variants={{
                hidden: { opacity: 0, y: 8 },
                show: { opacity: 1, y: 0 },
              }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.996 }}
            >
              <Link href={action.href} className="ds-quick-launch-row">
                <span className="ds-quick-launch-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div className="ds-quick-launch-content">
                  <strong>{action.label}</strong>
                  <span>{action.description}</span>
                </div>
                <ArrowUpRight className="ds-quick-launch-arrow" size={16} aria-hidden="true" />
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
