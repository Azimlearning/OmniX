import { basename, extname } from 'path';

const TYPES: Record<string, string> = {
  '.csv': 'text/csv; charset=utf-8',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.rtf': 'application/rtf',
  '.srt': 'application/x-subrip; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.zip': 'application/zip',
};

export function contentTypeFor(name: string): string {
  return TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * Turns a name that came from someone's computer into one that is safe as a file, an asset key and
 * a URL. Letters from any alphabet are kept; the extension survives shortening.
 */
export function safeFileName(input: string, fallback = 'file'): string {
  const name = basename(input.replaceAll('\\', '/')).normalize('NFC').replace(/[<>:"|?*#%\u0000-\u001f\u007f]/g, '-').replace(/\s+/g, ' ').trim();
  const extension = extname(name).slice(0, 12);
  const base = name.slice(0, name.length - extname(name).length).replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 100);
  return `${base || fallback}${extension}`;
}

/** Header values must be plain ASCII, so the real name goes in the encoded form beside a fallback. */
export function attachment(name: string): string {
  const ascii = name.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '').trim();
  const plain = ascii && !ascii.startsWith('.') ? ascii : `download${extname(name).replace(/[^.\w]/g, '')}`;
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
}

export function downloadResponse(data: Uint8Array, name: string, contentType = contentTypeFor(name)): Response {
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': attachment(name),
      'Content-Length': String(data.byteLength),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
