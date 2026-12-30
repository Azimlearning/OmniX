// The video tools for a hosted site: the same jobs FFmpeg does on a local install, done by the
// visitor's own browser. The clip never leaves their computer. Load this file on demand.
import {
  ALL_FORMATS, AudioBufferSink, AudioBufferSource, BlobSource, BufferTarget, CanvasSink, CanvasSource, Conversion, Input, Mp3OutputFormat,
  Mp4OutputFormat, Output, QUALITY_HIGH, QUALITY_MEDIUM, QUALITY_VERY_HIGH, VideoSample, VideoSampleSource, canEncodeAudio, canEncodeVideo,
  type ConversionOptions, type InputAudioTrack, type InputVideoTrack, type OutputFormat,
} from 'mediabunny';
import { renderOptionsError } from '@/lib/motionforge/limits';
import { parseSubtitles, type Cue } from './subtitles';

export interface BrowserRun {
  signal: AbortSignal;
  onProgress: (percent: number) => void;
}

export interface BrowserResult {
  blob: Blob;
  name: string;
}

const SAMPLE_RATE = 48_000;

async function readyToEncode(video: boolean) {
  if (video && (typeof VideoEncoder === 'undefined' || !(await canEncodeVideo('avc')))) {
    throw new Error('This browser cannot make MP4 videos. Use a current version of Chrome, Edge or Safari.');
  }
  // Not every browser can write AAC, and none can write MP3.
  if (video && !(await canEncodeAudio('aac'))) (await import('@mediabunny/aac-encoder')).registerAacEncoder();
  if (!video && !(await canEncodeAudio('mp3'))) (await import('@mediabunny/mp3-encoder')).registerMp3Encoder();
}

const open = (file: File) => new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
const renamed = (file: File, ending: string) => `${file.name.replace(/\.[^.]*$/, '') || 'clip'}${ending}`;

async function finished(output: Output, format: OutputFormat): Promise<Blob> {
  const { buffer } = output.target as BufferTarget;
  if (!buffer?.byteLength) throw new Error('The result came out empty.');
  return new Blob([buffer], { type: format.mimeType.split(';')[0] });
}

async function convert(input: Input, format: OutputFormat, options: Omit<ConversionOptions, 'input' | 'output'>, run: BrowserRun): Promise<Blob> {
  const output = new Output({ format, target: new BufferTarget() });
  const conversion = await Conversion.init({ input, output, tracks: 'primary', showWarnings: false, ...options });
  // Never hand back a video that has quietly lost its sound or picture.
  const lost = conversion.discardedTracks.find((track) => track.reason !== 'discarded_by_user');
  if (lost) throw new Error(`This browser cannot read the ${lost.track.type === 'audio' ? 'sound' : 'picture'} in this file. Try another browser, or convert the clip first.`);
  if (!conversion.isValid) throw new Error('This file has nothing in it that can be converted.');
  conversion.onProgress = (progress) => run.onProgress(progress * 100);
  const cancel = () => void conversion.cancel();
  run.signal.addEventListener('abort', cancel, { once: true });
  try {
    run.signal.throwIfAborted();
    await conversion.execute();
  } finally {
    run.signal.removeEventListener('abort', cancel);
  }
  return finished(output, format);
}

/** Opens a clip for the length of one piece of work, and turns "not a video" into a plain sentence. */
async function withClip<T>(file: File, work: (input: Input) => Promise<T>): Promise<T> {
  const input = open(file);
  try {
    if (!(await input.canRead())) throw new Error(`${file.name} is not a video or sound file this browser can read.`);
    return await work(input);
  } finally {
    input.dispose();
  }
}

const needsPicture = async (input: Input, name: string) => {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error(`${name} has no picture in it.`);
  return track;
};

const even = (n: number) => Math.max(2, n - (n % 2));

/** H.264 has no odd frame sizes, and screen recordings often do. This squeezes the picture by one pixel. */
function evenSize(track: InputVideoTrack) {
  const [width, height] = [even(track.displayWidth), even(track.displayHeight)];
  return width === track.displayWidth && height === track.displayHeight ? {} : { width, height, fit: 'fill' as const, allowRotationMetadata: false };
}

export async function trim(file: File, start: number, duration: number, run: BrowserRun): Promise<BrowserResult> {
  if (!(start >= 0) || !(duration > 0)) throw new Error('Start must be 0 or more, and duration more than 0.');
  await readyToEncode(true);
  return withClip(file, async (input) => {
    const picture = await needsPicture(input, file.name);
    const length = await input.computeDuration();
    if (start >= length) throw new Error(`Start is past the end of the video (it is ${length.toFixed(1)} seconds long).`);
    // Always encoded afresh, so the cut lands on the second asked for and not the nearest key frame.
    const blob = await convert(input, new Mp4OutputFormat(), {
      trim: { start, end: Math.min(start + duration, length) },
      video: { codec: 'avc', bitrate: QUALITY_HIGH, forceTranscode: true, ...evenSize(picture) },
      audio: { codec: 'aac', bitrate: QUALITY_HIGH, forceTranscode: true },
    }, run);
    return { blob, name: renamed(file, '-trimmed.mp4') };
  });
}

const QUALITY_FOR = { '18': QUALITY_VERY_HIGH, '23': QUALITY_HIGH, '28': QUALITY_MEDIUM } as Record<string, typeof QUALITY_HIGH>;

export async function toMp4(file: File, quality: string, run: BrowserRun): Promise<BrowserResult> {
  await readyToEncode(true);
  return withClip(file, async (input) => {
    const picture = await needsPicture(input, file.name);
    const blob = await convert(input, new Mp4OutputFormat(), {
      video: { codec: 'avc', bitrate: QUALITY_FOR[quality] ?? QUALITY_HIGH, forceTranscode: true, ...evenSize(picture) },
      audio: { codec: 'aac', bitrate: QUALITY_HIGH },
    }, run);
    return { blob, name: renamed(file, '.mp4') };
  });
}

async function sound(file: File, audio: { bitrate: number; numberOfChannels?: number; sampleRate?: number }, run: BrowserRun): Promise<Blob> {
  await readyToEncode(false);
  return withClip(file, async (input) => {
    if (!(await input.getPrimaryAudioTrack())) throw new Error('This file has no sound in it.');
    return convert(input, new Mp3OutputFormat(), { video: { discard: true }, audio: { codec: 'mp3', ...audio } }, run);
  });
}

export const extractAudio = async (file: File, run: BrowserRun): Promise<BrowserResult> => ({ blob: await sound(file, { bitrate: 192_000 }, run), name: renamed(file, '.mp3') });

/** Small speech-quality sound, so a long clip fits in one request to the caption service. */
export async function speechAudio(file: File, run: BrowserRun): Promise<File> {
  const blob = await sound(file, { bitrate: 32_000, numberOfChannels: 1, sampleRate: 16_000 }, run);
  if (blob.size > 4 * 1024 * 1024) throw new Error('This clip is too long for captions here. Trim it to 15 minutes or less.');
  return new File([blob], 'speech.mp3', { type: 'audio/mpeg' });
}

type Pen = OffscreenCanvasRenderingContext2D;

function wrap(pen: Pen, text: string, width: number): string[] {
  return text.split('\n').flatMap((line) => {
    const rows: string[] = [];
    let row = '';
    for (const word of line.split(' ')) {
      const longer = row ? `${row} ${word}` : word;
      if (row && pen.measureText(longer).width > width) {
        rows.push(row);
        row = word;
      } else row = longer;
    }
    return [...rows, row];
  });
}

function drawCues(pen: Pen, cues: Cue[], width: number, height: number) {
  const size = Math.max(14, Math.round(Math.min(width, height) / 16));
  pen.font = `600 ${size}px Arial, Helvetica, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.lineJoin = 'round';
  pen.lineWidth = Math.max(3, size / 6);
  const rows = cues.flatMap((cue) => wrap(pen, cue.text, width * 0.9));
  rows.forEach((row, index) => {
    const y = height - size * 0.9 - (rows.length - 1 - index) * size * 1.25;
    pen.strokeStyle = '#000';
    pen.strokeText(row, width / 2, y);
    pen.fillStyle = '#fff';
    pen.fillText(row, width / 2, y);
  });
}

export async function addSubtitles(file: File, subtitles: File, run: BrowserRun): Promise<BrowserResult> {
  const cues = parseSubtitles(await subtitles.text());
  if (!cues.length) throw new Error('No subtitles were found in that file. Use an SRT, VTT or ASS file.');
  await readyToEncode(true);
  return withClip(file, async (input) => {
    const track = await needsPicture(input, file.name);
    const canvas = new OffscreenCanvas(even(track.displayWidth), even(track.displayHeight));
    const pen = canvas.getContext('2d', { alpha: false })!;
    const blob = await convert(input, new Mp4OutputFormat(), {
      video: {
        ...evenSize(track), codec: 'avc', bitrate: QUALITY_HIGH, forceTranscode: true, allowRotationMetadata: false,
        process: (sample) => {
          sample.draw(pen, 0, 0, canvas.width, canvas.height);
          const showing = cues.filter((cue) => sample.timestamp >= cue.start && sample.timestamp < cue.end);
          if (showing.length) drawCues(pen, showing, canvas.width, canvas.height);
          return canvas;
        },
      },
      audio: { codec: 'aac', bitrate: QUALITY_HIGH },
    }, run);
    return { blob, name: renamed(file, '-subtitled.mp4') };
  });
}

/** One stretch of a clip's sound at 48 kHz stereo, silent wherever the clip has none. */
async function soundBetween(track: InputAudioTrack | null, from: number, length: number): Promise<AudioBuffer> {
  const mixer = new OfflineAudioContext(2, Math.max(1, Math.round(length * SAMPLE_RATE)), SAMPLE_RATE);
  if (track) {
    // A little extra on each side, so changing the sample rate leaves no click where stretches meet.
    const early = Math.min(from, 0.05);
    const start = from - early;
    const whole = mixer.createBuffer(track.numberOfChannels, Math.ceil((early + length + 0.05) * track.sampleRate), track.sampleRate);
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers(start, start + whole.duration)) {
      const at = Math.round((timestamp - start) * track.sampleRate);
      for (let channel = 0; channel < whole.numberOfChannels; channel++) {
        const samples = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
        const skip = Math.max(0, -at);
        const room = whole.length - Math.max(0, at);
        if (skip < samples.length && room > 0) whole.copyToChannel(samples.subarray(skip, skip + room), channel, Math.max(0, at));
      }
    }
    const player = mixer.createBufferSource();
    player.buffer = whole;
    player.connect(mixer.destination);
    player.start(0, early);
  }
  return mixer.startRendering();
}

const STRETCH_SECONDS = 20;

export async function joinClips(files: File[], run: BrowserRun): Promise<BrowserResult> {
  if (files.length < 2) throw new Error('Choose at least two clips.');
  await readyToEncode(true);
  const inputs = files.map(open);
  const format = new Mp4OutputFormat();
  const output = new Output({ format, target: new BufferTarget() });
  try {
    const clips = await Promise.all(inputs.map(async (input, index) => {
      if (!(await input.canRead())) throw new Error(`${files[index].name} is not a video this browser can read.`);
      const video = await needsPicture(input, files[index].name);
      const audio = await input.getPrimaryAudioTrack();
      for (const track of [video, audio]) {
        if (track && !(await track.canDecode())) throw new Error(`This browser cannot read the ${track.type === 'audio' ? 'sound' : 'picture'} in ${files[index].name}.`);
      }
      const begins = Math.max(0, await video.getFirstTimestamp());
      return { video, audio, begins, length: (await input.computeDuration()) - begins };
    }));
    const total = clips.reduce((sum, clip) => sum + clip.length, 0);
    // The first clip sets the size. Others are fitted inside it without stretching.
    const width = even(clips[0].video.displayWidth);
    const height = even(clips[0].video.displayHeight);

    const pictures = new VideoSampleSource({ codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(pictures);
    const sounds = clips.some((clip) => clip.audio) ? new AudioBufferSource({ codec: 'aac', bitrate: QUALITY_HIGH }) : null;
    if (sounds) output.addAudioTrack(sounds);
    await output.start();

    const addPictures = async () => {
      let offset = 0;
      for (const clip of clips) {
        const sink = new CanvasSink(clip.video, { width, height, fit: 'contain', poolSize: 2 });
        for await (const frame of sink.canvases()) {
          run.signal.throwIfAborted();
          const at = frame.timestamp - clip.begins;
          if (at < 0) continue;
          const sample = new VideoSample(frame.canvas, { timestamp: offset + at, duration: frame.duration });
          await pictures.add(sample);
          sample.close();
          run.onProgress(((offset + at) / total) * 100);
        }
        offset += clip.length;
      }
      pictures.close();
    };
    const addSounds = async () => {
      if (!sounds) return;
      for (const clip of clips) {
        for (let from = 0; from < clip.length; from += STRETCH_SECONDS) {
          run.signal.throwIfAborted();
          await sounds.add(await soundBetween(clip.audio, clip.begins + from, Math.min(STRETCH_SECONDS, clip.length - from)));
        }
      }
      sounds.close();
    };
    await Promise.all([addPictures(), addSounds()]);
    await output.finalize();
    return { blob: await finished(output, format), name: 'joined.mp4' };
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel().catch(() => {});
    throw error;
  } finally {
    inputs.forEach((input) => input.dispose());
  }
}

const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
const share = (value: number) => Math.min(1, Math.max(0, value));

/** MotionForge's "velocity" text: letters rise, sharpen and fade in one after another. */
export async function kineticText(text: string, durationInFrames: number, run: BrowserRun): Promise<BrowserResult> {
  const [width, height, fps] = [1280, 720, 30];
  const invalid = renderOptionsError({ text: text.trim(), fps, width, height, durationInFrames });
  if (invalid) throw new Error(invalid);
  await readyToEncode(true);

  const canvas = new OffscreenCanvas(width, height);
  const pen = canvas.getContext('2d', { alpha: false })!;
  pen.font = 'bold 80px Inter, system-ui, sans-serif';
  const letters = [...text.trim()].map((letter) => ({ letter, width: pen.measureText(letter).width }));
  const rows: (typeof letters)[] = [[]];
  let used = 0;
  for (const letter of letters) {
    if (used + letter.width > width) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)!.push(letter);
    used += letter.width;
  }

  const format = new Mp4OutputFormat();
  const output = new Output({ format, target: new BufferTarget() });
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: fps });
  try {
    await output.start();
    for (let frame = 0; frame < durationInFrames; frame++) {
      run.signal.throwIfAborted();
      pen.filter = 'none';
      pen.globalAlpha = 1;
      pen.fillStyle = '#000';
      pen.fillRect(0, 0, width, height);
      pen.fillStyle = '#fff';
      pen.textBaseline = 'middle';
      let index = 0;
      rows.forEach((row, rowIndex) => {
        let x = rows.length > 1 ? 0 : (width - row.reduce((sum, { width: w }) => sum + w, 0)) / 2;
        const y = height / 2 + (rowIndex - (rows.length - 1) / 2) * 97;
        for (const { letter, width: letterWidth } of row) {
          const since = frame - index++ * 3;
          pen.globalAlpha = share(since / 15);
          const blur = 20 * (1 - share(since / 10));
          pen.filter = blur > 0 ? `blur(${blur}px)` : 'none';
          if (pen.globalAlpha > 0) pen.fillText(letter, x, y + 100 * (1 - easeOutBack(share(since / 20))));
          x += letterWidth;
        }
      });
      await source.add(frame / fps, 1 / fps);
      run.onProgress(((frame + 1) / durationInFrames) * 100);
    }
    await output.finalize();
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel().catch(() => {});
    throw error;
  }
  return { blob: await finished(output, format), name: 'motionforge.mp4' };
}
