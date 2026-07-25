// Thin FFmpeg wrapper. Each method builds a structured FfmpegJob and hands it to an injected `run`,
// so the *argument construction* (the part with real cross-platform gotchas) is unit-testable with a
// fake run — same DI pattern as lib/stirling/client.ts / lib/providers/*. The real defaultRun maps an
// FfmpegJob onto fluent-ffmpeg and wires its progress/end/error events.
import ffmpeg from 'fluent-ffmpeg';
import { join } from 'path';

export interface FfmpegInput {
  path: string;
  // Options that must precede the input (e.g. ['-ss', '5'] for a fast input-side seek).
  inputOptions?: string[];
}

export interface FfmpegJob {
  inputs: FfmpegInput[];
  outputOptions: string[];
  output: string;
}

export type RunFn = (job: FfmpegJob, onProgress?: (pct: number) => void) => Promise<void>;

// Escape a path for embedding inside FFmpeg's `subtitles=` filter argument. On Windows the drive
// colon and backslashes break the filtergraph parser unless escaped — the classic burn-in footgun.
export function escapeSubtitlesPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

export function escapeDrawtext(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function defaultRun(ffmpegPath?: string): RunFn {
  if (ffmpegPath) ffmpeg.setFfmpegPath(ffmpegPath);
  return (job, onProgress) =>
    new Promise<void>((resolve, reject) => {
      const cmd = ffmpeg();
      for (const input of job.inputs) {
        cmd.input(input.path);
        if (input.inputOptions?.length) cmd.inputOptions(input.inputOptions);
      }
      cmd
        .outputOptions(job.outputOptions)
        .on('progress', (p) => {
          if (onProgress && typeof p.percent === 'number') onProgress(Math.max(0, Math.min(100, p.percent)));
        })
        .on('end', () => resolve())
        .on('error', (err) => reject(err instanceof Error ? err : new Error(String(err))))
        .save(job.output);
    });
}

export function createFfmpegClient({ run, ffmpegPath }: { run?: RunFn; ffmpegPath?: string } = {}) {
  const exec: RunFn = run ?? defaultRun(ffmpegPath);

  return {
    // Fast input-side seek + stream copy = near-instant, no re-encode. The P3 "thin slice".
    trim: (input: string, output: string, opts: { start: number | string; duration: number | string }, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: input, inputOptions: ['-ss', String(opts.start)] }],
          outputOptions: ['-t', String(opts.duration), '-c', 'copy'],
          output,
        },
        onProgress
      ),

    transcode: (
      input: string,
      output: string,
      opts: { videoCodec?: string; preset?: string; crf?: number } = {},
      onProgress?: (n: number) => void
    ) =>
      exec(
        {
          inputs: [{ path: input }],
          outputOptions: [
            '-c:v', opts.videoCodec ?? 'libx264',
            '-preset', opts.preset ?? 'fast',
            '-crf', String(opts.crf ?? 23),
            '-c:a', 'aac',
          ],
          output,
        },
        onProgress
      ),

    extractAudio: (input: string, output: string, opts: { codec?: string } = {}, onProgress?: (n: number) => void) =>
      exec(
        { inputs: [{ path: input }], outputOptions: ['-vn', '-acodec', opts.codec ?? 'libmp3lame'], output },
        onProgress
      ),

    // Concat-demuxer: the caller writes a temp list file (lines: `file '/abs/path'`). Stream copy.
    concat: (listFilePath: string, output: string, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: listFilePath, inputOptions: ['-f', 'concat', '-safe', '0'] }],
          outputOptions: ['-c', 'copy'],
          output,
        },
        onProgress
      ),

    burnSubtitles: (input: string, subPath: string, output: string, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: input }],
          outputOptions: ['-vf', `subtitles='${escapeSubtitlesPath(subPath)}'`],
          output,
        },
        onProgress
      ),

    // A filter always re-encodes video. Audio is copied unchanged. This is deliberately separate
    // from image watermarking: the P4 safety boundary needs an equally visible marker for video.
    watermarkVideo: (input: string, output: string, text = 'AI-GENERATED', onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: input }],
          outputOptions: [
            '-vf',
            `drawtext=text='${escapeDrawtext(text)}':x=w-text_w-24:y=h-text_h-24:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8`,
            '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-c:a', 'copy',
          ],
          output,
        },
        onProgress
      ),

    // Image-sequence to video (e.g. Playwright frame-by-frame screenshots). framesDir must contain
    // frame-000000.png, frame-000001.png, ... — the %06d pattern is fixed, not caller-configurable.
    framesToVideo: (framesDir: string, output: string, opts: { fps: number }, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: join(framesDir, 'frame-%06d.png'), inputOptions: ['-framerate', String(opts.fps)] }],
          outputOptions: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p'],
          output,
        },
        onProgress
      ),
  };
}
