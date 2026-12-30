'use client';

import { jobFileHref } from '@/components/video/DownloadLink';
import { rememberJob } from '@/lib/home/visitor-history';

export type ImageResult = { src: string; mimeType: string; path: string; provider: string; prompt: string };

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
    if (!res.ok || !data?.job?.output_path) {
      if (res.status === 413) return { error: 'The image is too large for the server. Choose a smaller one.' };
      return { error: data?.job?.error ?? data?.error ?? `The server answered with status ${res.status}.` };
    }
    rememberJob('image', data.job.type, data.job.output_path);
    return {
      result: {
        src: jobFileHref(data.job),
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
  const { src } = result;
  const ext = result.mimeType === 'image/jpeg' ? 'jpg' : result.mimeType.split('/')[1];
  return (
    <div className="space-y-2">
      {result.path && <p className="text-xs text-gray-500 break-all">Saved to: {result.path}</p>}
      <img src={src} alt={result.prompt} className="max-w-full border" />
      <a href={src} download={`omnix-image.${ext}`} className="result-link">
        Download image
      </a>
    </div>
  );
}
