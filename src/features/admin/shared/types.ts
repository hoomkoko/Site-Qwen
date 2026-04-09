/**
 * Shared admin API response contracts.
 *
 * Every admin API endpoint should return one of these shapes:
 * - AdminListResponse<T>  — paginated collections
 * - AdminDetailResponse<T> — single resource
 * - AdminMutationResponse<T> — create/update/delete result
 * - AdminErrorResponse — error payload with optional field-level errors
 */

export type AdminPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  nextCursor?: string | null;
  hasMore?: boolean;
};

export type AdminListResponse<T> = {
  data: T[];
  pagination: AdminPagination;
  meta?: Record<string, unknown>;
};

export type AdminDetailResponse<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export type AdminMutationResponse<T = unknown> = {
  data: T;
  message?: string;
};

export type AdminFieldErrors = Record<string, string[]>;

export type AdminErrorResponse = {
  error: {
    code: string;
    message: string;
    fieldErrors?: AdminFieldErrors;
  };
};

/* ------------------------------------------------------------------ */
/*  Helpers to build typed responses from Next.js route handlers       */
/* ------------------------------------------------------------------ */

export function okList<T>(data: T[], pagination: AdminPagination, meta?: Record<string, unknown>) {
  return { data, pagination, meta };
}

export function okDetail<T>(data: T, meta?: Record<string, unknown>) {
  return { data, meta };
}

export function okMutate<T = unknown>(data: T, message?: string) {
  return { data, message };
}

export function errResponse(
  code: string,
  message: string,
  fieldErrors?: AdminFieldErrors
): AdminErrorResponse {
  return { error: { code, message, fieldErrors } };
}

export function isListResponse<T>(value: unknown): value is AdminListResponse<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'pagination' in value &&
    Array.isArray((value as AdminListResponse<T>).data)
  );
}
