import { createThrottle } from '@/lib/auth/throttle';

/**
 * A public demo (OMNIX_DEMO=1) is open without a password, so it only offers what is free and
 * keeps nothing about its visitors: PDF tools on small files, the canvas and live face filters.
 */
export function demoMode(): boolean {
  return process.env.OMNIX_DEMO === '1';
}

// 40 tool runs in 15 minutes is plenty for a visitor and little for a script.
const runs = createThrottle({ max: 40 });

const CLOSED = 'This is a public demo, so tools that cost money or need a big server are switched off. Run OmniX yourself to use them.';

/** Why a demo visitor may not make this API call, or nothing when they may. */
export function demoRefusal(method: string, url: URL, caller: string): { status: number; error: string } | undefined {
  const { pathname, searchParams } = url;
  if (!pathname.startsWith('/api/')) return undefined;
  if (method === 'GET') {
    // A result's key is too long to guess. A job number is not needed here, so it is not accepted.
    const open = pathname === '/api/home' || (pathname === '/api/workspace/download' && searchParams.has('key') && !searchParams.has('jobId'));
    return open ? undefined : { status: 403, error: CLOSED };
  }
  const free = pathname.startsWith('/api/pdf/') && pathname !== '/api/pdf/analyze' && pathname !== '/api/pdf/upload';
  if (!free) return { status: 403, error: CLOSED };
  if (runs.wait(caller)) return { status: 429, error: 'That is a lot of files for a demo. Wait a few minutes, then carry on.' };
  runs.fail(caller);
  return undefined;
}
