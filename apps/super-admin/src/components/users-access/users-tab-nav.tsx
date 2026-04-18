'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export type UsersTab = 'members' | 'invitations' | 'roles' | 'audit';

const TABS: { key: UsersTab; label: string }[] = [
  { key: 'members', label: 'Members' },
  { key: 'invitations', label: 'Invitations' },
  { key: 'roles', label: 'Roles' },
  { key: 'audit', label: 'Audit log' },
];

export function UsersTabNav() {
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get('tab') as UsersTab | null) ?? 'members';

  return (
    <nav className="ua-tab-nav" role="tablist" aria-label="Users & Access sections">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={`/users-access${tab.key === 'members' ? '' : `?tab=${tab.key}`}`}
          role="tab"
          className="ua-tab"
          data-active={activeTab === tab.key ? 'true' : 'false'}
          aria-selected={activeTab === tab.key}
          aria-controls={`ua-panel-${tab.key}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
