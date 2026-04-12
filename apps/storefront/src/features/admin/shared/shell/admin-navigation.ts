import type { LucideIcon } from 'lucide-react';
import {
  CalendarCheck,
  Cog,
  FileText,
  Globe,
  Home,
  ImageIcon,
  Inbox,
  LayoutDashboard,
  LockKeyhole,
  Mail,
  Map,
  MapPin,
  MessageSquare,
  PlusCircle,
  Settings,
  Shield,
  SlidersHorizontal,
  Tag,
  Users,
} from 'lucide-react';

import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import {
  hasAdminCapability,
  type AdminCapability,
} from '@/features/admin/shared/utils/permissions';

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  capability: AdminCapability;
  exact?: boolean;
  badgeKey?: 'bookings' | 'messages';
}

export interface AdminNavGroup {
  id: string;
  label: string;
  description: string;
  items: AdminNavItem[];
}

export interface AdminQuickCreateItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  capability: AdminCapability;
}

export const adminNavigationGroups: AdminNavGroup[] = [
  {
    id: 'command-center',
    label: 'Command Center',
    description: 'See what needs attention first and keep the operation healthy.',
    items: [
      {
        href: adminRoutes.dashboard(),
        label: 'Dashboard',
        icon: LayoutDashboard,
        exact: true,
        capability: 'dashboard:view',
      },
      {
        href: adminRoutes.jobs(),
        label: 'Jobs & Sync',
        icon: Cog,
        capability: 'jobs:view',
      },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    description: 'Shape tours, destinations, taxonomy, and the asset library.',
    items: [
      { href: adminRoutes.tours(), label: 'Tours', icon: Map, capability: 'tours:read' },
      {
        href: adminRoutes.categories(),
        label: 'Categories',
        icon: Tag,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.destinations(),
        label: 'Destinations',
        icon: Globe,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.locations(),
        label: 'Locations',
        icon: MapPin,
        capability: 'taxonomy:manage',
      },
      {
        href: adminRoutes.gallery(),
        label: 'Gallery',
        icon: ImageIcon,
        capability: 'gallery:manage',
      },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    description: 'Manage the homepage story and editorial output.',
    items: [
      {
        href: adminRoutes.homepage(),
        label: 'Homepage',
        icon: Home,
        capability: 'homepage:manage',
      },
      { href: adminRoutes.posts(), label: 'Blog', icon: FileText, capability: 'posts:manage' },
    ],
  },
  {
    id: 'revenue-bookings',
    label: 'Revenue & Bookings',
    description: 'Keep money flowing and booking queues moving.',
    items: [
      {
        href: adminRoutes.bookings(),
        label: 'Bookings',
        icon: CalendarCheck,
        badgeKey: 'bookings',
        capability: 'bookings:read',
      },
    ],
  },
  {
    id: 'crm-support',
    label: 'CRM & Support',
    description: 'Handle inboxes, reviews, and subscriber relationships.',
    items: [
      {
        href: adminRoutes.messages(),
        label: 'Messages',
        icon: Inbox,
        badgeKey: 'messages',
        capability: 'messages:manage',
      },
      {
        href: adminRoutes.reviews(),
        label: 'Reviews',
        icon: MessageSquare,
        capability: 'reviews:moderate',
      },
      {
        href: adminRoutes.newsletter(),
        label: 'Subscribers',
        icon: Mail,
        capability: 'newsletter:read',
      },
    ],
  },
  {
    id: 'team-access',
    label: 'Team & Access',
    description: 'Control users, roles, and who can operate each workflow.',
    items: [
      { href: adminRoutes.users(), label: 'Users', icon: Users, capability: 'users:manage' },
      {
        href: adminRoutes.roles(),
        label: 'Roles & Permissions',
        icon: LockKeyhole,
        capability: 'roles:manage',
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    description: 'Configure settings, auditing, and feature rollout controls.',
    items: [
      {
        href: adminRoutes.settings(),
        label: 'Settings',
        icon: Settings,
        capability: 'settings:manage',
      },
      { href: adminRoutes.audit(), label: 'Audit Logs', icon: Shield, capability: 'audit:read' },
      {
        href: adminRoutes.featureFlags(),
        label: 'Feature Flags',
        icon: SlidersHorizontal,
        capability: 'featureFlags:manage',
      },
    ],
  },
];

export const adminQuickCreateItems: AdminQuickCreateItem[] = [
  {
    capability: 'tours:write',
    href: adminRoutes.newTour(),
    label: 'New tour',
    description: 'Create a new sellable product.',
    icon: PlusCircle,
  },
  {
    capability: 'posts:manage',
    href: adminRoutes.newPost(),
    label: 'New post',
    description: 'Start a new editorial draft.',
    icon: FileText,
  },
  {
    capability: 'taxonomy:manage',
    href: adminRoutes.newDestination(),
    label: 'New destination',
    description: 'Add a new catalog location.',
    icon: Globe,
  },
];

export function getVisibleAdminNavigation(role?: string | null) {
  return adminNavigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasAdminCapability(role, item.capability)),
    }))
    .filter((group) => group.items.length > 0);
}

export function getVisibleAdminQuickCreate(role?: string | null) {
  return adminQuickCreateItems.filter((item) => hasAdminCapability(role, item.capability));
}
