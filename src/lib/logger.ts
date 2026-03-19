import fs from "fs";
import path from "path";

type LogLevel = "info" | "warn" | "error";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  userId?: string;
  ip?: string;
  details?: unknown;
}

export interface LogFilter {
  level?: LogLevel;
  event?: string;
  userId?: string;
  from?: string; // ISO date
  to?: string;   // ISO date
  search?: string;
}

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "app.log");
const MAX_LOG_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_ROTATED_FILES = 5;

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function rotateIfNeeded() {
  try {
    if (!fs.existsSync(LOG_FILE)) return;
    const stats = fs.statSync(LOG_FILE);
    if (stats.size < MAX_LOG_SIZE) return;

    // Shift existing rotated files: app.4.log → app.5.log, etc.
    for (let i = MAX_ROTATED_FILES - 1; i >= 1; i--) {
      const older = path.join(LOG_DIR, `app.${i + 1}.log`);
      const newer = path.join(LOG_DIR, `app.${i}.log`);
      if (fs.existsSync(newer)) {
        if (i + 1 > MAX_ROTATED_FILES) {
          fs.unlinkSync(newer);
        } else {
          fs.renameSync(newer, older);
        }
      }
    }
    // Current app.log → app.1.log
    fs.renameSync(LOG_FILE, path.join(LOG_DIR, "app.1.log"));
  } catch {
    // Rotation failure should not break logging
  }
}

export function log(
  level: LogLevel,
  event: string,
  extra?: { userId?: string; ip?: string; details?: unknown }
) {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...extra,
  };

  if (process.env.NODE_ENV === "production") {
    try {
      ensureLogDir();
      rotateIfNeeded();
      fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + "\n");
    } catch {
      console.error("[LOGGER] File write failed:", JSON.stringify(entry));
    }
  } else {
    const prefix = level === "error" ? "❌" : level === "warn" ? "⚠️" : "ℹ️";
    console.log(`${prefix} [${event}]`, extra?.details ?? "");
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

    const raw = fs.readFileSync(LOG_FILE, "utf-8");
    const lines = raw.trim().split("\n").filter(Boolean);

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
    const raw = fs.readFileSync(LOG_FILE, "utf-8");
    const events = new Set<string>();
    for (const line of raw.trim().split("\n")) {
      try {
        const entry = JSON.parse(line) as LogEntry;
        events.add(entry.event);
      } catch { /* skip */ }
    }
    return Array.from(events).sort();
  } catch {
    return [];
  }
}
