import { log } from '@/lib/logger';

type TelemetryParams = {
  operation: string;
  durationMs: number;
  statusCode: number;
  userId?: string | null;
  details?: Record<string, unknown>;
};

function toLatencyBucket(durationMs: number) {
  if (durationMs < 100) return '<100ms';
  if (durationMs < 300) return '100-299ms';
  if (durationMs < 1000) return '300-999ms';
  if (durationMs < 3000) return '1-2.9s';
  return '>=3s';
}

function toFailureBucket(statusCode: number) {
  if (statusCode === 400) return 'validation';
  if (statusCode === 401 || statusCode === 403) return 'auth';
  if (statusCode === 404) return 'not-found';
  if (statusCode === 409) return 'conflict';
  if (statusCode === 429) return 'rate-limit';
  if (statusCode >= 500) return 'server';
  return 'unknown';
}

export function logAdminOperationSuccess(params: TelemetryParams) {
  log('info', 'ADMIN_OPERATION_METRIC', {
    userId: params.userId ?? undefined,
    durationMs: params.durationMs,
    details: {
      operation: params.operation,
      statusCode: params.statusCode,
      outcome: 'success',
      latencyBucket: toLatencyBucket(params.durationMs),
      ...(params.details ?? {}),
    },
  });
}

export function logAdminOperationFailure(params: TelemetryParams) {
  const level = params.statusCode >= 500 ? 'error' : 'warn';

  log(level, 'ADMIN_OPERATION_METRIC', {
    userId: params.userId ?? undefined,
    durationMs: params.durationMs,
    details: {
      operation: params.operation,
      statusCode: params.statusCode,
      outcome: 'failure',
      latencyBucket: toLatencyBucket(params.durationMs),
      failureBucket: toFailureBucket(params.statusCode),
      ...(params.details ?? {}),
    },
  });
}
