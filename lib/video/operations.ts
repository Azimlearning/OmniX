// The video tools that need to look at the input before running FFmpeg.
import { stat, writeFile } from 'fs/promises';
import { createFfmpegClient } from '../ffmpeg/client';
import { probeMedia, type MediaInfo } from '../ffmpeg/probe';
import { cleanup } from './workspace';

type Client = ReturnType<typeof createFfmpegClient>;
type Progress = (pct: number) => void;

export const WHISPER_MAX_BYTES = 25 * 1024 * 1024;
export const X264_PRESETS = ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow', 'placebo'];

// Run one output-producing step. A failed or empty result leaves no file behind; inputs are always
// removed.
export async function produce(output: string, inputs: string[], work: () => Promise<unknown>): Promise<void> {
  try {
    await work();
    const size = await stat(output).then((s) => s.size, () => 0);
    if (size === 0) throw new Error('FFmpeg produced an empty file');
  } catch (error) {
    await cleanup(output);
    if (error instanceof Error && /Invalid data found when processing input/.test(error.message)) {
      throw new Error('This is not a video or sound file that can be read.');
    }
    throw error;
  } finally {
    await cleanup(...inputs);
  }
}

export async function trimVideo(
  client: Client,
  input: string,
  output: string,
  range: { start: number; duration: number },
  onProgress?: Progress
): Promise<void> {
  const { duration } = await probeMedia(input);
  if (duration && range.start >= duration) {
    throw new Error(`Start is past the end of the video (it is ${duration.toFixed(1)} seconds long).`);
  }
  await client.trim(input, output, range, onProgress);
}

// Stream copy only works when every clip has the same streams.
function canStreamCopy(clips: MediaInfo[]): boolean {
  const [first] = clips;
  if (!['h264', 'hevc'].includes(first.video!.codec)) return false;
  if (first.audio && !['aac', 'mp3'].includes(first.audio.codec)) return false;
  const signature = (c: MediaInfo) => JSON.stringify([c.video, c.audio]);
  return clips.every((c) => signature(c) === signature(first));
}

export async function concatClips(
  client: Client,
  paths: string[],
  output: string,
  listPath: string,
  onProgress?: Progress
): Promise<void> {
  const clips = await Promise.all(paths.map(probeMedia));
  if (clips.some((c) => !c.video)) throw new Error('Every file to join needs a video track.');

  if (canStreamCopy(clips)) {
    // concat-demuxer list file: one `file '<abs path>'` per line, single quotes escaped.
    await writeFile(listPath, paths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
    await client.concat(listPath, output, onProgress);
    return;
  }

  // The first clip sets the frame. FFmpeg applies rotation on decode, so swap the sides to match.
  const first = clips[0].video!;
  const sideways = Math.abs(first.rotation) % 180 === 90;
  const even = (n: number) => Math.max(2, n - (n % 2));
  const [num, den] = first.fps.split('/').map(Number);
  const rate = num / (den || 1);
  await client.concatReencode(
    clips.map((c, i) => ({ path: paths[i], duration: c.duration, hasAudio: !!c.audio })),
    output,
    {
      width: even(sideways ? first.height : first.width),
      height: even(sideways ? first.width : first.height),
      fps: rate >= 1 && rate <= 60 ? first.fps : '30',
    },
    onProgress
  );
}

export async function extractAudioTrack(client: Client, input: string, output: string, onProgress?: Progress) {
  if (!(await probeMedia(input)).audio) throw new Error('This video has no audio track.');
  await client.extractAudio(input, output, {}, onProgress);
}

// Whisper takes at most 25 MB, so send it speech-quality audio only. Returns the duration for the
// cost estimate.
export async function prepareWhisperAudio(
  client: Client,
  input: string,
  output: string,
  maxBytes = WHISPER_MAX_BYTES
): Promise<number | undefined> {
  const info = await probeMedia(input);
  if (!info.audio) throw new Error('This file has no audio track to transcribe.');
  await client.speechAudio(input, output);
  if ((await stat(output)).size > maxBytes) {
    throw new Error('The audio is still over the 25 MB transcription limit after compression. Trim it into shorter parts and try again.');
  }
  return info.duration || undefined;
}
