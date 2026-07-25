import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { get, put } from '@vercel/blob';

const execFileAsync = promisify(execFile);
const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};
const blobToken = required('BLOB_READ_WRITE_TOKEN');
const signingSecret = required('OMNIX_WORKER_SIGNING_SECRET');
const callbackUrl = required('OMNIX_CALLBACK_URL');
const maxBytes = Number(process.env.OMNIX_MEDIA_MAX_BYTES ?? 2_000_000_000);

function sign(value) {
  return createHmac('sha256', signingSecret).update(JSON.stringify(value)).digest('hex');
}

function verify(value, signature) {
  const expected = Buffer.from(sign(value), 'hex');
  const received = Buffer.from(signature ?? '', 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}

async function callback(event) {
  const response = await fetch(callbackUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-omnix-signature': sign(event) },
    body: JSON.stringify(event),
  });
  if (!response.ok) throw new Error(`Job callback failed with HTTP ${response.status}`);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Task payload is too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); } catch { reject(new Error('Task payload is not valid JSON')); }
    });
    req.on('error', reject);
  });
}

async function downloadAsset(key, destination) {
  const result = await get(key, { token: blobToken, access: 'private' });
  if (!result || result.statusCode !== 200 || !result.stream) throw new Error(`Input asset is unavailable: ${key}`);
  if (result.blob.size > maxBytes) throw new Error(`Input exceeds OMNIX_MEDIA_MAX_BYTES (${maxBytes})`);
  await pipeline(Readable.fromWeb(result.stream), createWriteStream(destination));
}

async function trim(payload) {
  const { jobId, inputAssetKeys, options } = payload;
  if (!Array.isArray(inputAssetKeys) || inputAssetKeys.length !== 1) throw new Error('Trim requires exactly one input asset');
  const start = Number(options?.start);
  const duration = Number(options?.duration);
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(duration) || duration <= 0) throw new Error('Trim options are invalid');

  const workDir = await mkdtemp(join(tmpdir(), 'omnix-media-'));
  try {
    const input = join(workDir, 'input');
    const output = join(workDir, 'trimmed.mp4');
    await downloadAsset(inputAssetKeys[0], input);
    await execFileAsync('ffmpeg', ['-y', '-ss', String(start), '-i', input, '-t', String(duration), '-c', 'copy', output]);
    const data = await readFile(output);
    if (data.byteLength > maxBytes) throw new Error(`Output exceeds OMNIX_MEDIA_MAX_BYTES (${maxBytes})`);
    const outputAssetKey = `video/trimmed-${jobId}.mp4`;
    await put(outputAssetKey, data, {
      token: blobToken,
      access: 'private',
      contentType: 'video/mp4',
      addRandomSuffix: false,
    });
    await callback({ version: 1, jobId, status: 'done', progress: 100, outputAssetKey, provider: 'ffmpeg-cloud-run' });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function processTask(payload) {
  if (!payload || payload.version !== 1 || typeof payload.jobId !== 'string' || payload.module !== 'video') {
    throw new Error('Unsupported worker payload');
  }
  await callback({ version: 1, jobId: payload.jobId, status: 'running', progress: 0 });
  if (payload.kind === 'trim') return trim(payload);
  throw new Error(`Unsupported media job: ${payload.kind}`);
}

const server = createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/healthz') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true }));
  }
  if (req.method !== 'POST' || req.url !== '/tasks') {
    res.writeHead(404);
    return res.end();
  }
  try {
    const payload = await readJson(req);
    if (!verify(payload, req.headers['x-omnix-signature'])) throw new Error('Invalid task signature');
    await processTask(payload);
    res.writeHead(204);
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: message }));
  }
});

server.listen(Number(process.env.PORT ?? 8080), '0.0.0.0');
