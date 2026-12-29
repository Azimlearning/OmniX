// Shared filesystem helpers for the video and face routes. FFmpeg reads/writes real files (unlike the
// PDF lane), so uploads must be staged to disk first.
import { extname, join } from 'path';
import { mkdir, writeFile, rm } from 'fs/promises';
import { homedir } from 'os';
import { randomUUID } from 'crypto';

// Vercel's filesystem is read-only except /tmp.
export const workspaceDir = () =>
  process.env.OMNIX_WORKSPACE_DIR ?? (process.env.VERCEL === '1' ? '/tmp/omnix/workspace' : join(homedir(), 'OmniX', 'workspace'));

export const videoDir = () => join(workspaceDir(), 'video');
export const videoTmpDir = () => join(videoDir(), 'tmp');
export const faceDir = () => join(workspaceDir(), 'face');

// Stage an uploaded File to a unique temp path so FFmpeg can read it. The client's file name is never
// used in the path (it may hold `../`, `:` or `?`); only a plain extension survives. Returns the path;
// the caller is responsible for cleanup (see cleanup()).
export async function stageUpload(file: File): Promise<string> {
  await mkdir(videoTmpDir(), { recursive: true });
  const extension = /^\.[a-z0-9]{1,8}$/i.exec(extname(file.name))?.[0].toLowerCase() ?? '';
  const path = join(videoTmpDir(), `${randomUUID()}${extension}`);
  await writeFile(path, Buffer.from(await file.arrayBuffer()));
  return path;
}

// A multipart field that is really a file with something in it, otherwise null.
export function uploadedFile(value: FormDataEntryValue | null): File | null {
  return value !== null && typeof value !== 'string' && value.size > 0 ? value : null;
}

export async function ensureVideoDir(): Promise<string> {
  const dir = videoDir();
  await mkdir(dir, { recursive: true });
  return dir;
}

// Best-effort cleanup of temp inputs; never throws (a failed unlink must not fail the job).
export async function cleanup(...paths: string[]): Promise<void> {
  await Promise.all(paths.map((p) => rm(p, { force: true }).catch(() => {})));
}
