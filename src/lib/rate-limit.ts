// Fixed-window counters kept in memory. Serverless instances are short-lived
// and separate from each other, so a limit here slows a single address down
// rather than enforcing a global quota.
export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type Window = { count: number; resetAt: number };

export function createRateLimiter(options: { windowMs: number; max: number; maxKeys?: number }) {
  const { windowMs, max, maxKeys = 2000 } = options;
  const windows = new Map<string, Window>();

  return function take(key: string, now = Date.now()): RateLimitResult {
    const current = windows.get(key);
    const retryAfterSeconds = Math.max(1, Math.ceil(windowMs / 1000));

    if (!current || current.resetAt <= now) {
      if (windows.size >= maxKeys) {
        for (const [name, window] of windows) {
          if (window.resetAt <= now) windows.delete(name);
        }
        if (windows.size >= maxKeys) windows.clear();
      }
      windows.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: Math.max(0, max - 1), retryAfterSeconds };
    }

    if (current.count >= max) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, remaining: Math.max(0, max - current.count), retryAfterSeconds };
  };
}
