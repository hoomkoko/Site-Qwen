import fs from 'fs';
import { appendFile, mkdir, stat, rename, unlink } from 'fs/promises';
import path from 'path';
import * as Sentry from '@sentry/nextjs';

type LogLevel = 'info' | 'warn' | 'error';
type LogExtra = {
  userId?: string;
  ip?: string;
  requestId?: string;
  method?: string;
  route?: string;
  statusCode?: number;
  durationMs?: number;
  details?: unknown;
};

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  userId?: string;
  ip?: string;
  requestId?: string;
  method?: string;
  route?: string;
  statusCode?: number;
  durationMs?: number;
  details?: unknown;
}

export interface LogFilter {
  level?: LogLevel;
  event?: string;
  userId?: string;
  requestId?: string;
  method?: string;
  route?: string;
  statusCode?: number;
  from?: string; // ISO date
  to?: string; // ISO date
  search?: string;
}

export interface LogSummary {
  total: number;
  byLevel: Record<LogLevel, number>;
  errorRate: number;
  slowRequests: number;
  topEvents: Array<{ event: string; count: number }>;
  topRoutes: Array<{ route: string; count: number; avgDurationMs: number; p95DurationMs: number }>;
  recentErrors: LogEntry[];
}

const LOG_DIR = path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'app.log');
const MAX_LOG_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_ROTATED_FILES = 5;
const SECRET_KEYS = /token|secret|password|authorization|cookie|paymentid|iyzico|captcha/i;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_PATTERN = /(?:\+?\d[\d\s().-]{6,}\d)/g;

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

export function redactLogValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .replace(EMAIL_PATTERN, '[redacted-email]')
      .replace(PHONE_PATTERN, '[redacted-phone]');
  }

  if (Array.isArray(value)) {
    return value.map(redactLogValue);
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactLogValue(value.message),
    };
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        SECRET_KEYS.test(key) ? '[redacted]' : redactLogValue(entry),
      ])
    );
  }

  return value;
}

export function log(level: LogLevel, event: string, extra?: LogExtra) {
  const redactedExtra = extra
    ? ({
        ...extra,
        ip: extra.ip ? (redactLogValue(extra.ip) as string) : undefined,
        details: redactLogValue(extra.details),
      } satisfies LogExtra)
    : undefined;
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...redactedExtra,
  };

  // Forward to Sentry
  if (level === 'error') {
    Sentry.captureException(
      extra?.details instanceof Error
        ? extra.details
        : new Error(`[${event}] ${JSON.stringify(redactedExtra?.details)}`),
      { tags: { event }, extra: { ...redactedExtra } }
    );
  } else if (level === 'warn') {
    Sentry.captureMessage(`[${event}] ${JSON.stringify(redactedExtra?.details ?? '')}`, {
      level: 'warning',
      tags: { event },
      extra: { ...redactedExtra },
    });
  }

  if (process.env.NODE_ENV === 'production') {
    // Async file write — fire-and-forget to avoid blocking the request
    writeLogAsync(entry).catch(() => {
      console.error('[LOGGER] File write failed:', JSON.stringify(entry));
    });
  } else {
    const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : 'ℹ️';
    console.log(`${prefix} [${event}]`, redactedExtra?.details ?? '');
  }
}

// ─── Async file write with queue ──────────────────────────────────────────────
let writeQueue: Promise<void> = Promise.resolve();

async function writeLogAsync(entry: LogEntry): Promise<void> {
  // Serialize writes via promise chain to avoid interleaved lines
  writeQueue = writeQueue.then(async () => {
    await ensureLogDirAsync();
    await rotateIfNeededAsync();
    await appendFile(LOG_FILE, JSON.stringify(entry) + '\n', 'utf-8');
  });
  return writeQueue;
}

async function ensureLogDirAsync(): Promise<void> {
  try {
    await stat(LOG_DIR);
  } catch {
    await mkdir(LOG_DIR, { recursive: true });
  }
}

async function rotateIfNeededAsync(): Promise<void> {
  try {
    const stats = await stat(LOG_FILE);
    if (stats.size < MAX_LOG_SIZE) return;

    for (let i = MAX_ROTATED_FILES - 1; i >= 1; i--) {
      const older = path.join(LOG_DIR, `app.${i + 1}.log`);
      const newer = path.join(LOG_DIR, `app.${i}.log`);
      try {
        await stat(newer);
        if (i + 1 > MAX_ROTATED_FILES) {
          await unlink(newer);
        } else {
          await rename(newer, older);
        }
      } catch {
        /* file doesn't exist — skip */
      }
    }
    await rename(LOG_FILE, path.join(LOG_DIR, 'app.1.log'));
  } catch {
    /* rotation failure should not break logging */
  }
}

/**
 * Read logs from file with optional filtering and pagination.
 * Returns parsed log entries from newest to oldest.
 */
export function readLogs(
  filter: LogFilter = {},
  page = 1,
  limit = 50
): { logs: LogEntry[]; total: number } {
  try {
    ensureLogDir();
    if (!fs.existsSync(LOG_FILE)) return { logs: [], total: 0 };

    const raw = fs.readFileSync(LOG_FILE, 'utf-8');
    const lines = raw.trim().split('\n').filter(Boolean);

    let entries: LogEntry[] = [];
    for (const line of lines) {
      try {
        entries.push(JSON.parse(line) as LogEntry);
      } catch {
        // Skip malformed lines
      }
    }

    // Apply filters
    if (filter.level) {
      entries = entries.filter((e) => e.level === filter.level);
    }
    if (filter.event) {
      entries = entries.filter((e) => e.event === filter.event);
    }
    if (filter.userId) {
      entries = entries.filter((e) => e.userId === filter.userId);
    }
    if (filter.requestId) {
      entries = entries.filter((e) => e.requestId === filter.requestId);
    }
    if (filter.method) {
      entries = entries.filter((e) => e.method === filter.method);
    }
    if (filter.route) {
      entries = entries.filter((e) => e.route === filter.route);
    }
    if (filter.statusCode !== undefined) {
      entries = entries.filter((e) => e.statusCode === filter.statusCode);
    }
    if (filter.from) {
      const fromDate = new Date(filter.from).getTime();
      if (!isNaN(fromDate)) {
        entries = entries.filter((e) => new Date(e.timestamp).getTime() >= fromDate);
      }
    }
    if (filter.to) {
      const toDate = new Date(filter.to).getTime();
      if (!isNaN(toDate)) {
        entries = entries.filter((e) => new Date(e.timestamp).getTime() <= toDate);
      }
    }
    if (filter.search) {
      const s = filter.search.toLowerCase();
      entries = entries.filter(
        (e) =>
          e.event.toLowerCase().includes(s) ||
          (e.userId && e.userId.toLowerCase().includes(s)) ||
          (e.ip && e.ip.toLowerCase().includes(s)) ||
          (e.details && JSON.stringify(e.details).toLowerCase().includes(s))
      );
    }

    // Newest first
    entries.reverse();

    const total = entries.length;
    const start = (page - 1) * limit;
    const paginated = entries.slice(start, start + limit);

    return { logs: paginated, total };
  } catch {
    return { logs: [], total: 0 };
  }
}

/**
 * Get distinct event names from the current log file (for filter dropdowns).
 */
export function getLogEvents(): string[] {
  try {
    if (!fs.existsSync(LOG_FILE)) return [];
    const raw = fs.readFileSync(LOG_FILE, 'utf-8');
    const events = new Set<string>();
    for (const line of raw.trim().split('\n')) {
      try {
        const entry = JSON.parse(line) as LogEntry;
        events.add(entry.event);
      } catch {
        /* skip */
      }
    }
    return Array.from(events).sort();
  } catch {
    return [];
  }
}

export function getLogSummary(filter: LogFilter = {}): LogSummary {
  const { logs } = readLogs(filter, 1, 5000);
  const chronological = [...logs].reverse();
  const byLevel: Record<LogLevel, number> = { info: 0, warn: 0, error: 0 };
  const topEventsMap = new Map<string, number>();
  const routeStats = new Map<string, { count: number; durations: number[] }>();

  for (const entry of chronological) {
    byLevel[entry.level] += 1;
    topEventsMap.set(entry.event, (topEventsMap.get(entry.event) || 0) + 1);

    if (entry.route) {
      const current = routeStats.get(entry.route) || { count: 0, durations: [] };
      current.count += 1;
      if (typeof entry.durationMs === 'number') {
        current.durations.push(entry.durationMs);
      }
      routeStats.set(entry.route, current);
    }
  }

  const total = chronological.length;
  const recentErrors = logs.filter((entry) => entry.level === 'error').slice(0, 10);
  const slowRequests = chronological.filter((entry) => (entry.durationMs || 0) >= 1000).length;

  return {
    total,
    byLevel,
    errorRate: total ? Number((byLevel.error / total).toFixed(4)) : 0,
    slowRequests,
    topEvents: Array.from(topEventsMap.entries())
      .map(([event, count]) => ({ event, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    topRoutes: Array.from(routeStats.entries())
      .map(([route, stats]) => {
        const sorted = [...stats.durations].sort((a, b) => a - b);
        const avgDurationMs = sorted.length
          ? Math.round(sorted.reduce((sum, value) => sum + value, 0) / sorted.length)
          : 0;
        const p95DurationMs = sorted.length
          ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
          : 0;
        return { route, count: stats.count, avgDurationMs, p95DurationMs };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    recentErrors,
  };
}
