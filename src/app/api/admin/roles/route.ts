export const dynamic = 'force-dynamic';

import { requireAdminCapability, AuthError } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  getAdminCapabilities,
  getAdminRoleLabel,
  hasAdminAccess,
} from '@/features/admin/shared/utils/permissions';
import { adminRoleValues } from '@/features/admin/shared/schemas/admin-role-schema';

const roleDescriptions: Record<string, string> = {
  CUSTOMER: 'Public storefront customers without access to the admin workspace.',
  GUIDE: 'Field operators who support live tour delivery outside the admin surface.',
  ADMIN: 'Full-spectrum operators who can manage content, operations, and system settings.',
  SUPER_ADMIN: 'Platform stewards with broad authority across every admin control surface.',
  EDITOR: 'Content editors focused on homepage, tours, blog, and moderation workflows.',
  OPERATIONS_MANAGER: 'Operations leads overseeing bookings, jobs, support, and audit trails.',
  SUPPORT_AGENT: 'Support teammates handling inbox, bookings context, and review triage.',
  FINANCE_VIEWER: 'Finance stakeholders with read-only visibility into commercial activity.',
  CONTENT_MANAGER: 'Marketing and merchandising owners for homepage, tours, and blog content.',
};

export async function GET() {
  try {
    await requireAdminCapability('roles:manage');

    const [staffUsers, recentAssignments] = await Promise.all([
      prisma.user.findMany({
        where: { role: { not: 'CUSTOMER' } },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
        orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.auditLog.findMany({
        where: {
          targetType: 'User',
          action: 'UPDATE_USER_ROLE',
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const roles = adminRoleValues.map((role) => {
      const members = staffUsers.filter((user) => user.role === role);

      return {
        role,
        label: getAdminRoleLabel(role),
        description: roleDescriptions[role] ?? 'No description provided.',
        capabilities: [...getAdminCapabilities(role)],
        memberCount: members.length,
        members: members.map((member) => ({
          ...member,
          createdAt: member.createdAt.toISOString(),
        })),
      };
    });

    return successResponse({
      roles,
      totalStaff: staffUsers.length,
      adminAccessRoleCount: roles.filter((role) => hasAdminAccess(role.role)).length,
      assignedRoleCount: roles.filter((role) => role.memberCount > 0).length,
      recentAssignments: recentAssignments.map((entry) => ({
        ...entry,
        createdAt: entry.createdAt.toISOString(),
      })),
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.status);
    }

    return errorResponse('Internal server error', 500);
  }
}
