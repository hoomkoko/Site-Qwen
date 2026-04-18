function asTrimmedString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export interface NormalizedUsersAccessUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  createdAt: string | null;
}

export interface NormalizedUsersAccessAuditEntry {
  id: string;
  action: string;
  userEmail: string | null;
  targetId: string | null;
  createdAt: string;
  metadata: Record<string, unknown>;
}

function normalizeUsersAccessUser(value: unknown): NormalizedUsersAccessUser | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as {
    id?: unknown;
    name?: unknown;
    email?: unknown;
    role?: unknown;
    createdAt?: unknown;
  };

  const id = asTrimmedString(record.id);
  const role = asTrimmedString(record.role);

  if (!id || !role) {
    return null;
  }

  return {
    id,
    name: asTrimmedString(record.name),
    email: asTrimmedString(record.email),
    role,
    createdAt: asTrimmedString(record.createdAt),
  };
}

export function normalizeUsersAccessGatewayUsers(value: unknown): NormalizedUsersAccessUser[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const users = (value as { users?: unknown }).users;
  if (!Array.isArray(users)) {
    return [];
  }

  return users
    .map((user) => normalizeUsersAccessUser(user))
    .filter((user): user is NormalizedUsersAccessUser => Boolean(user));
}

export function normalizeUsersAccessRoleMembers(value: unknown): NormalizedUsersAccessUser[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((member) => normalizeUsersAccessUser(member))
    .filter((member): member is NormalizedUsersAccessUser => Boolean(member));
}

export function normalizeUsersAccessAuditEntries(
  value: unknown
): NormalizedUsersAccessAuditEntry[] {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const rawEntries = (value as { data?: unknown }).data;
  if (!Array.isArray(rawEntries)) {
    return [];
  }

  return rawEntries
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }

      const record = entry as {
        id?: unknown;
        action?: unknown;
        userEmail?: unknown;
        targetId?: unknown;
        createdAt?: unknown;
        metadata?: unknown;
      };

      const id = asTrimmedString(record.id);
      const action = asTrimmedString(record.action);
      const createdAt = asTrimmedString(record.createdAt);

      if (!id || !action || !createdAt) {
        return null;
      }

      return {
        id,
        action,
        userEmail: asTrimmedString(record.userEmail),
        targetId: asTrimmedString(record.targetId),
        createdAt,
        metadata:
          record.metadata && typeof record.metadata === 'object' && !Array.isArray(record.metadata)
            ? (record.metadata as Record<string, unknown>)
            : {},
      } satisfies NormalizedUsersAccessAuditEntry;
    })
    .filter((entry): entry is NormalizedUsersAccessAuditEntry => Boolean(entry));
}

export function extractCreateStaffUserTempPassword(value: unknown): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return asTrimmedString((value as { tempPassword?: unknown }).tempPassword);
}

export function extractCreatedStaffUserId(value: unknown): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return asTrimmedString((value as { id?: unknown }).id);
}
