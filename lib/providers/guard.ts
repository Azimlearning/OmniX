// Shared safety rails for provider adapters: a readable error for a missing key, and a time limit on
// every external call so a hung provider cannot hang the request.

/** Call inside a real client, never at import, so a missing key only fails the provider that needs it. */
export function requireKey(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** For SDK calls that take no AbortSignal. The underlying request is abandoned, not cancelled. */
export async function withTimeout<T>(work: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms / 1000} seconds`)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Fetch a provider's result URL. The time limit covers the body too, not just the headers. */
export async function downloadBytes(
  fetchFn: typeof fetch,
  url: string,
  what: string,
  ms = 120_000
): Promise<Buffer> {
  const res = await fetchFn(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`Failed to download ${what}: ${res.status}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (data.length === 0) throw new Error(`Failed to download ${what}: the file was empty`);
  return data;
}

/** fal's ApiError message is often just "Not Found"; say which model failed and with what status. */
export async function falCall<T>(model: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 404) throw new Error(`fal model ${model} was not found. It may have been removed by fal.`);
    if (status === 401 || status === 403) throw new Error(`fal rejected the request (${status}). Check FAL_KEY and your fal balance.`);
    if (!status) throw error;
    const body = JSON.stringify((error as { body?: unknown }).body ?? '').slice(0, 300);
    throw new Error(`fal model ${model} failed (${status}): ${body}`);
  }
}
