import { headers } from 'next/headers';
import { createThrottle } from '@/lib/auth/throttle';

/**
 * A public site (OMNIX_PUBLIC=1) is open without a password. Anyone who is not the signed-in owner is
 * a visitor: they may use what is listed here, and nothing they do is shown to anyone else.
 */
export const publicMode = (): boolean => process.env.OMNIX_PUBLIC === '1';

/** Set by proxy.ts on every request to a public site, replacing anything the caller sent. */
export const CALLER_HEADER = 'x-omnix-caller';

/** True unless the proxy vouched for the owner, so a request that somehow skipped it gets less, not more. */
export async function isVisitor(): Promise<boolean> {
  if (!publicMode()) return false;
  try {
    return (await headers()).get(CALLER_HEADER) !== 'owner';
  } catch {
    return true;
  }
}

export const VISITOR_PREFIX = 'visitor/';

/** Where to store a result. Visitors' files live apart, so they can be fenced off and cleaned up. */
export async function ownedKey(key: string): Promise<string> {
  return (await isVisitor()) ? `${VISITOR_PREFIX}${key}` : key;
}

/** The most visitors together may cost the owner in a day. Nothing is open until the owner sets it. */
export function visitorBudget(): number {
  const value = Number(process.env.OMNIX_VISITOR_AI_DAILY_USD);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** A budget is only a limit when it is remembered. On Vercel that takes a real database. */
export const visitorAiOpen = (): boolean => publicMode() && visitorBudget() > 0 && (process.env.VERCEL !== '1' || Boolean(process.env.DATABASE_URL));

const AI_ROUTES = new Set(['/api/pdf/analyze', '/api/image/generate', '/api/image/edit', '/api/face/swap', '/api/video/generate', '/api/video/transcribe']);
const FREE_ROUTES = new Set(['/api/video/seedance', '/api/auth/login', '/api/auth/logout']);

// 60 tool runs in 15 minutes is plenty for a person and little for a script.
const runs = createThrottle({ max: 60 });
const aiRuns = createThrottle({ max: 6 });

export const AI_CLOSED = 'The AI tools cost money to run, so they are closed to visitors right now. Everything else is free to use.';
const CLOSED = 'This is only available to the owner of this site.';
const SLOW_DOWN = 'That is a lot of runs in a short time. Wait a few minutes, then carry on.';

/** Why a visitor may not make this API call, or nothing when they may. Unlisted routes are closed. */
export function visitorRefusal(method: string, url: URL, caller: string): { status: number; error: string } | undefined {
  const { pathname, searchParams } = url;
  if (!pathname.startsWith('/api/')) return undefined;
  if (method === 'GET' || method === 'HEAD') {
    // A result's key is too long to guess. Job numbers are not needed here, so they are not accepted.
    const ownFile = pathname === '/api/workspace/download' && searchParams.get('key')?.startsWith(VISITOR_PREFIX) && !searchParams.has('jobId');
    return ownFile || ['/api/home', '/api/visitor', '/api/pdf/upload'].includes(pathname) ? undefined : { status: 403, error: CLOSED };
  }
  if (method !== 'POST') return { status: 403, error: CLOSED };
  if (FREE_ROUTES.has(pathname)) return undefined;
  const ai = AI_ROUTES.has(pathname);
  if (ai && !visitorAiOpen()) return { status: 403, error: AI_CLOSED };
  if (!ai && !pathname.startsWith('/api/pdf/')) return { status: 403, error: CLOSED };
  const limit = ai ? aiRuns : runs;
  if (limit.wait(caller)) return { status: 429, error: SLOW_DOWN };
  limit.fail(caller);
  return undefined;
}
