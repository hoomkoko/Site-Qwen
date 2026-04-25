import { NextRequest, NextResponse } from 'next/server';
import { type AdminCapability } from '@sealand/auth';
import { AuthError, requireAdminCapability, type SafeUser } from '@/lib/auth';
import { errorResponse, logApiTrace, startRequestTrace, withTraceHeaders } from '@/lib/api-utils';

export function withAdminCapability(
  capability: AdminCapability,
  route: string,
  handler: (req: NextRequest, admin: SafeUser) => Promise<Response | NextResponse>
) {
  return async (req: NextRequest) => {
    const trace = startRequestTrace(req, route);

    try {
      const admin = await requireAdminCapability(capability);
      const response = await handler(req, admin);
      return response instanceof NextResponse ? withTraceHeaders(response, trace) : response;
    } catch (error) {
      if (error instanceof AuthError) {
        const response = errorResponse(error.message, error.status);
        logApiTrace(trace, {
          event: 'AUTHZ_DENIED',
          statusCode: error.status,
          level: 'warn',
        });
        return withTraceHeaders(response, trace);
      }

      const response = errorResponse('Internal server error', 500);
      logApiTrace(trace, {
        event: 'API_UNHANDLED_ERROR',
        statusCode: 500,
        level: 'error',
      });
      return withTraceHeaders(response, trace);
    }
  };
}
