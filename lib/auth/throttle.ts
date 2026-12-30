const WINDOW_MS = 15 * 60 * 1000;
const MAX_CALLERS = 5000;

/**
 * After too many tries a caller has to wait. Kept in memory, so each server instance counts for
 * itself. That is enough to make guessing a decent password hopeless.
 */
export function createThrottle({ max, now = Date.now }: { max: number; now?: () => number }) {
  const failures = new Map<string, { count: number; until: number }>();
  return {
    /** Seconds left to wait, or 0 when this caller may try. */
    wait(caller: string): number {
      const entry = failures.get(caller);
      if (!entry || entry.until <= now()) return 0;
      return entry.count >= max ? Math.ceil((entry.until - now()) / 1000) : 0;
    },
    fail(caller: string): void {
      const entry = failures.get(caller);
      const count = entry && entry.until > now() ? entry.count + 1 : 1;
      failures.delete(caller);
      failures.set(caller, { count, until: now() + WINDOW_MS });
      if (failures.size > MAX_CALLERS) failures.delete(failures.keys().next().value!);
    },
    succeed(caller: string): void {
      failures.delete(caller);
    },
  };
}

/** Who is calling. Vercel sets the first header itself; elsewhere a caller can fake it, so pair it with a limit for everyone. */
export function callerOf(headers: Headers): string {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
}
