// ─── In-Memory Rate Limiting & Brute Force Protection ───
// Single-instance safe (Docker tek container). Redis yok.

// ─── Rate Limiting ──────────────────────────────────────────

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSec: number
): Promise<{ allowed: boolean; current: number }> {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, current: 1 };
  }

  entry.count++;

  if (rateLimitMap.size > 10_000) {
    for (const [k, v] of rateLimitMap) {
      if (now > v.resetAt) rateLimitMap.delete(k);
    }
  }

  return { allowed: entry.count <= limit, current: entry.count };
}

// ─── Brute Force Protection ─────────────────────────────────

const bruteMap = new Map<string, { count: number; lockedUntil: number }>();

export async function checkBruteForce(
  key: string,
  threshold: number = 5,
  lockoutSec: number = 900
): Promise<{ locked: boolean; remainingMs: number }> {
  const entry = bruteMap.get(key);
  if (!entry) return { locked: false, remainingMs: 0 };

  const now = Date.now();
  if (entry.lockedUntil && now < entry.lockedUntil) {
    return { locked: true, remainingMs: entry.lockedUntil - now };
  }

  if (entry.lockedUntil && now >= entry.lockedUntil) {
    bruteMap.delete(key);
  }

  return { locked: false, remainingMs: 0 };
}

export async function recordFailedAttempt(
  key: string,
  threshold: number = 5,
  lockoutSec: number = 900
): Promise<void> {
  const entry = bruteMap.get(key) || { count: 0, lockedUntil: 0 };
  entry.count++;

  if (entry.count >= threshold) {
    entry.lockedUntil = Date.now() + lockoutSec * 1000;
  }

  bruteMap.set(key, entry);

  if (bruteMap.size > 5_000) {
    const now = Date.now();
    for (const [k, v] of bruteMap) {
      if (!v.lockedUntil || now > v.lockedUntil) bruteMap.delete(k);
    }
  }
}

export async function clearFailedAttempts(key: string): Promise<void> {
  bruteMap.delete(key);
}
