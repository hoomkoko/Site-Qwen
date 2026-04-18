import { redirect } from 'next/navigation';

import { requireSuperAdminSession } from '@/lib/super-admin-auth';
import { canAccessSurface, type SuperAdminSurfaceId } from './super-admin-route-inventory';

interface RoleGateProps {
  surface: SuperAdminSurfaceId;
  children: React.ReactNode;
  /** Override redirect destination. Defaults to /dashboard */
  fallbackHref?: string;
}

/**
 * Server component that enforces surface-level role access.
 * Wrap any page's root content with this to prevent unauthorized access.
 */
export async function RoleGate({ surface, children, fallbackHref = '/dashboard' }: RoleGateProps) {
  const session = await requireSuperAdminSession();

  if (!canAccessSurface(surface, session.role)) {
    redirect(fallbackHref);
  }

  return <>{children}</>;
}
