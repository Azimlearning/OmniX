// Real FFmpeg on tiny generated clips: these are the failures a fake runner cannot show.
import { describe, test, expect, beforeAll, afterAll } from 'bun:test';
import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createFfmpegClient } from '../ffmpeg/client';
import { probeMedia } from '../ffmpeg/probe';
import { concatClips, extractAudioTrack, prepareWhisperAudio, produce, trimVideo } from './operations';

const client = createFfmpegClient();
let dir: string;
const at = (name: string) => join(dir, name);
const make = (...args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'pipe' });
const video = (size: string, seconds: number, rate = 30) => ['-f', 'lavfi', '-i', `testsrc=d=${seconds}:s=${size}:r=${rate}`];
const tone = (seconds: number) => ['-f', 'lavfi', '-i', `sine=d=${seconds}`];
// Duration of everything stored, including footage an MP4 edit list would hide.
const storedSeconds = (path: string) =>
  Number(
    execFileSync('ffprobe', ['-v', 'error', '-ignore_editlist', '1', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', path])
      .toString()
  );

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'omnix-video-'));
  make(...video('160x120', 6), ...tone(6), '-c:v', 'libx264', '-g', '300', '-keyint_min', '300', '-sc_threshold', '0', '-c:a', 'aac', at('long-gop.mp4'));
  make(...video('160x120', 1), ...tone(1), '-c:v', 'libx264', '-c:a', 'aac', at('a.mp4'));
  make(...video('128x72', 1, 25), '-c:v', 'libvpx', at('silent.webm'));
  make(...video('161x121', 1), '-pix_fmt', 'yuv420p', '-c:v', 'libvpx', at('odd.webm'));
}, 30000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('video tools', () => {
  test('trim keeps only the requested seconds, even between keyframes', async () => {
    await trimVideo(client, at('long-gop.mp4'), at('cut.mp4'), { start: 3, duration: 2 });
    expect(Math.abs(storedSeconds(at('cut.mp4')) - 2)).toBeLessThan(0.3);
  }, 15000);

  test('trim refuses a start past the end', async () => {
    await expect(trimVideo(client, at('a.mp4'), at('past.mp4'), { start: 9, duration: 1 })).rejects.toThrow('past the end');
  });

  test('joining clips that differ in codec, size, rate and audio gives one playable video', async () => {
    await concatClips(client, [at('a.mp4'), at('silent.webm')], at('joined.mp4'), at('list.txt'));
    const info = await probeMedia(at('joined.mp4'));
    expect(info.video).toMatchObject({ codec: 'h264', width: 160, height: 120 });
    expect(info.audio?.codec).toBe('aac');
    expect(Math.abs(info.duration - 2)).toBeLessThan(0.3);
  }, 15000);

  test('joining matching clips keeps the full length', async () => {
    await concatClips(client, [at('a.mp4'), at('a.mp4')], at('same.mp4'), at('list2.txt'));
    expect(Math.abs((await probeMedia(at('same.mp4'))).duration - 2)).toBeLessThan(0.3);
  });

  test('a rotated phone clip joins upright', async () => {
    make('-display_rotation', '90', '-i', at('a.mp4'), '-c', 'copy', at('rotated.mp4'));
    await concatClips(client, [at('rotated.mp4'), at('a.mp4')], at('upright.mp4'), at('list3.txt'));
    expect((await probeMedia(at('upright.mp4'))).video).toMatchObject({ width: 120, height: 160 });
  }, 15000);

  test('odd-sized video converts to an MP4 browsers can play', async () => {
    await client.transcode(at('odd.webm'), at('even.mp4'));
    expect((await probeMedia(at('even.mp4'))).video).toMatchObject({ width: 160, height: 120, pixFmt: 'yuv420p' });
  });

  test('subtitles burn when the folder name has a space', async () => {
    mkdirSync(at('John Smith'), { recursive: true });
    writeFileSync(at('John Smith/cap.srt'), '1\n00:00:00,000 --> 00:00:01,000\nHello\n');
    await client.burnSubtitles(at('a.mp4'), at('John Smith/cap.srt'), at('subbed.mp4'));
    expect((await probeMedia(at('subbed.mp4'))).duration).toBeGreaterThan(0.5);
  });

  test('transcription gets small mono audio and the real duration', async () => {
    const seconds = await prepareWhisperAudio(client, at('a.mp4'), at('speech.mp3'));
    expect(Math.abs(seconds! - 1)).toBeLessThan(0.3);
    expect((await probeMedia(at('speech.mp3'))).audio).toMatchObject({ codec: 'mp3', channels: 1, sampleRate: '16000' });
    await expect(prepareWhisperAudio(client, at('a.mp4'), at('big.mp3'), 100)).rejects.toThrow('25 MB');
  });

  test('a video without sound gets a plain message', async () => {
    await expect(extractAudioTrack(client, at('silent.webm'), at('none.mp3'))).rejects.toThrow('no audio track');
    await expect(prepareWhisperAudio(client, at('silent.webm'), at('none2.mp3'))).rejects.toThrow('no audio track');
  });

  test('a failed step leaves no output or temp input behind', async () => {
    writeFileSync(at('tmp-in'), 'x');
    await expect(
      produce(at('partial.mp4'), [at('tmp-in')], async () => {
        writeFileSync(at('partial.mp4'), 'half');
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');
    expect(existsSync(at('partial.mp4'))).toBe(false);
    expect(existsSync(at('tmp-in'))).toBe(false);
  });
});
