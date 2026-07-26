// Shared filesystem helpers for the video routes. FFmpeg reads/writes real files (unlike the PDF
// lane), so uploads must be staged to disk first.
import { join } from 'path';
import { mkdir, writeFile, rm } from 'fs/promises';
import { homedir } from 'os';
import { randomUUID } from 'crypto';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? (process.env.VERCEL === '1' ? '/tmp/omnix/workspace' : join(homedir(), 'OmniX', 'workspace'));

export const videoDir = () => join(WORKSPACE, 'video');
export const videoTmpDir = () => join(videoDir(), 'tmp');

// Stage an uploaded File to a unique temp path so FFmpeg can read it. Returns the path; the caller
// is responsible for cleanup (see cleanup()).
export async function stageUpload(file: File): Promise<string> {
  await mkdir(videoTmpDir(), { recursive: true });
  const path = join(videoTmpDir(), `${randomUUID()}-${file.name}`);
  await writeFile(path, Buffer.from(await file.arrayBuffer()));
  return path;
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
