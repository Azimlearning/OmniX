'use client';

export type ImageResult = { base64: string; mimeType: string; path: string; provider: string; prompt: string };

/** POST to an image route. Always resolves, with a sentence the user can act on when it fails. */
export async function requestImage(
  url: string,
  init: RequestInit,
  prompt: string
): Promise<{ result: ImageResult } | { error: string }> {
  try {
    const res = await fetch(url, init);
    // A proxy or platform error (too large, timeout) answers with HTML or plain text, not JSON.
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.imageBase64) {
      if (res.status === 413) return { error: 'The image is too large for the server. Choose a smaller one.' };
      return { error: data?.job?.error ?? data?.error ?? `The server answered with status ${res.status}.` };
    }
    return {
      result: {
        base64: data.imageBase64,
        mimeType: data.mimeType ?? 'image/png',
        path: data.job.output_path,
        provider: data.job.provider,
        prompt,
      },
    };
  } catch (err) {
    return { error: `Network error: ${err instanceof Error ? err.message : String(err)}` };
  }
}

export function ImageOutput({ result }: { result: ImageResult }) {
  const src = `data:${result.mimeType};base64,${result.base64}`;
  const ext = result.mimeType === 'image/jpeg' ? 'jpg' : result.mimeType.split('/')[1];
  return (
    <div className="space-y-2">
      {result.path && <p className="text-xs text-gray-500 break-all">Saved to: {result.path}</p>}
      <img src={src} alt={result.prompt} className="max-w-full border" />
      <a href={src} download={`omnix-image.${ext}`} className="inline-block text-sm underline">
        Download image
      </a>
    </div>
  );
}
