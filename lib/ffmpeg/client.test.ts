import { describe, test, expect } from 'bun:test';
import { createFfmpegClient, escapeDrawtext, escapeSubtitlesPath, type FfmpegJob } from './client';

// Capture the FfmpegJob each method produces, without touching the real binary.
function withCapture() {
  let captured: FfmpegJob | undefined;
  const client = createFfmpegClient({
    run: async (job) => {
      captured = job;
    },
  });
  return { client, get: () => captured! };
}

describe('createFfmpegClient().trim', () => {
  test('puts -ss on the input side (fast seek) and -t + stream copy on the output', async () => {
    const { client, get } = withCapture();
    await client.trim('/in.mp4', '/out.mp4', { start: 5, duration: 10 });
    const job = get();
    expect(job.inputs[0]).toEqual({ path: '/in.mp4', inputOptions: ['-ss', '5'] });
    expect(job.outputOptions).toEqual(['-t', '10', '-c', 'copy']);
    expect(job.output).toBe('/out.mp4');
  });
});

describe('createFfmpegClient().transcode', () => {
  test('uses libx264/fast/crf23/aac defaults', async () => {
    const { client, get } = withCapture();
    await client.transcode('/in.mov', '/out.mp4');
    expect(get().outputOptions).toEqual(['-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-c:a', 'aac']);
  });

  test('honours overrides', async () => {
    const { client, get } = withCapture();
    await client.transcode('/in.mov', '/out.mp4', { videoCodec: 'libx265', preset: 'slow', crf: 18 });
    expect(get().outputOptions).toEqual(['-c:v', 'libx265', '-preset', 'slow', '-crf', '18', '-c:a', 'aac']);
  });
});

describe('createFfmpegClient().extractAudio', () => {
  test('disables video and selects the audio codec', async () => {
    const { client, get } = withCapture();
    await client.extractAudio('/in.mp4', '/out.mp3');
    expect(get().outputOptions).toEqual(['-vn', '-acodec', 'libmp3lame']);
  });
});

describe('createFfmpegClient().concat', () => {
  test('uses the concat demuxer with -safe 0 on the list file and stream-copies', async () => {
    const { client, get } = withCapture();
    await client.concat('/tmp/list.txt', '/out.mp4');
    expect(get().inputs[0]).toEqual({ path: '/tmp/list.txt', inputOptions: ['-f', 'concat', '-safe', '0'] });
    expect(get().outputOptions).toEqual(['-c', 'copy']);
  });
});

describe('createFfmpegClient().burnSubtitles', () => {
  test('builds a subtitles filter with the escaped path', async () => {
    const { client, get } = withCapture();
    await client.burnSubtitles('/in.mp4', 'C:\\subs\\cap.srt', '/out.mp4');
    expect(get().outputOptions[0]).toBe('-vf');
    expect(get().outputOptions[1]).toBe("subtitles='C\\:/subs/cap.srt'");
  });
});

describe('createFfmpegClient().framesToVideo', () => {
  test('uses the fixed frame-%06d.png pattern with -framerate on the input side', async () => {
    const { client, get } = withCapture();
    await client.framesToVideo('/tmp/frames', '/out.mp4', { fps: 30 });
    const job = get();
    expect(job.inputs[0].path.replace(/\\/g, '/')).toBe('/tmp/frames/frame-%06d.png');
    expect(job.inputs[0].inputOptions).toEqual(['-framerate', '30']);
    expect(job.outputOptions).toEqual(['-c:v', 'libx264', '-pix_fmt', 'yuv420p']);
    expect(job.output).toBe('/out.mp4');
  });
});

describe('createFfmpegClient().watermarkVideo', () => {
  test('burns a visible marker and preserves the source audio stream', async () => {
    const { client, get } = withCapture();
    await client.watermarkVideo('/in.mp4', '/out.mp4');
    expect(get().outputOptions).toEqual([
      '-vf', "drawtext=text='AI-GENERATED':x=w-text_w-24:y=h-text_h-24:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8",
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-c:a', 'copy',
    ]);
  });
});

describe('escapeSubtitlesPath', () => {
  test('escapes the Windows drive colon and normalises backslashes', () => {
    expect(escapeSubtitlesPath('C:\\a\\b.srt')).toBe('C\\:/a/b.srt');
  });
});

describe('escapeDrawtext', () => {
  test('escapes FFmpeg drawtext separators and quotes', () => {
    expect(escapeDrawtext("AI: it's here")).toBe("AI\\: it\\'s here");
  });
});

describe('createFfmpegClient progress', () => {
  test('threads an onProgress callback through to run', async () => {
    let seen = -1;
    const client = createFfmpegClient({
      run: async (_job, onProgress) => {
        onProgress?.(42);
      },
    });
    await client.transcode('/in.mov', '/out.mp4', {}, (n) => {
      seen = n;
    });
    expect(seen).toBe(42);
  });
});
