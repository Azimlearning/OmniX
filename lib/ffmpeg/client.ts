// Thin FFmpeg wrapper. Each method builds a structured FfmpegJob and hands it to an injected `run`,
// so the *argument construction* (the part with real cross-platform gotchas) is unit-testable with a
// fake run — same DI pattern as the provider clients. The real defaultRun maps an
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
        // Spread, never pass the array: fluent-ffmpeg splits array entries at the first space, which
        // breaks filters holding a path such as C:/Users/John Smith/.
        if (input.inputOptions?.length) cmd.inputOptions(...input.inputOptions);
      }
      cmd
        .outputOptions(...job.outputOptions)
        .on('progress', (p) => {
          if (onProgress && typeof p.percent === 'number') onProgress(Math.max(0, Math.min(100, p.percent)));
        })
        .on('end', () => resolve())
        .on('error', (err) => reject(err instanceof Error ? err : new Error(String(err))))
        .save(job.output);
    });
}

// H.264 players need yuv420p, and yuv420p needs even dimensions.
const EVEN = 'scale=trunc(iw/2)*2:trunc(ih/2)*2';

export function createFfmpegClient({ run, ffmpegPath }: { run?: RunFn; ffmpegPath?: string } = {}) {
  const exec: RunFn = run ?? defaultRun(ffmpegPath);

  return {
    // Fast input-side seek, then re-encode: stream copy can only cut on keyframes, which keeps
    // seconds of unwanted footage in the file.
    trim: (input: string, output: string, opts: { start: number | string; duration: number | string }, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: input, inputOptions: ['-ss', String(opts.start)] }],
          outputOptions: [
            '-t', String(opts.duration),
            '-vf', EVEN,
            '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac',
          ],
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
            '-vf', EVEN,
            '-pix_fmt', 'yuv420p',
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

    // Mono 16 kHz MP3 for speech-to-text.
    speechAudio: (input: string, output: string) =>
      exec({ inputs: [{ path: input }], outputOptions: ['-vn', '-ac', '1', '-ar', '16000', '-b:a', '32k'], output }),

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

    // Join clips that differ: every clip is fitted to one frame size and rate, and clips without
    // sound get silence, so the concat filter sees identical streams.
    concatReencode: (
      clips: { path: string; duration: number; hasAudio: boolean }[],
      output: string,
      target: { width: number; height: number; fps: string },
      onProgress?: (n: number) => void
    ) => {
      const { width, height, fps } = target;
      const withAudio = clips.some((c) => c.hasAudio);
      const chains = clips.flatMap((clip, i) => {
        const video =
          `[${i}:v:0]scale=${width}:${height}:force_original_aspect_ratio=decrease,` +
          `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps},format=yuv420p[v${i}]`;
        if (!withAudio) return [video];
        const audio = clip.hasAudio
          ? `[${i}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:${clip.duration}[a${i}]`
          : `anullsrc=r=48000:cl=stereo,atrim=0:${clip.duration}[a${i}]`;
        return [video, audio];
      });
      const pads = clips.map((_, i) => `[v${i}]${withAudio ? `[a${i}]` : ''}`).join('');
      chains.push(`${pads}concat=n=${clips.length}:v=1:a=${withAudio ? 1 : 0}[v]${withAudio ? '[a]' : ''}`);
      return exec(
        {
          inputs: clips.map((c) => ({ path: c.path })),
          outputOptions: [
            '-filter_complex', chains.join(';'),
            '-map', '[v]',
            ...(withAudio ? ['-map', '[a]', '-c:a', 'aac'] : []),
            '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
          ],
          output,
        },
        onProgress
      );
    },

    burnSubtitles: (input: string, subPath: string, output: string, onProgress?: (n: number) => void) =>
      exec(
        {
          inputs: [{ path: input }],
          outputOptions: ['-vf', `subtitles='${escapeSubtitlesPath(subPath)}',${EVEN}`, '-pix_fmt', 'yuv420p'],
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
