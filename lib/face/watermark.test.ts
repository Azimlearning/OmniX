import { describe, test, expect } from 'bun:test';
import sharp from 'sharp';
import { applyWatermark } from './watermark';

async function solidPng(width: number, height: number, color: { r: number; g: number; b: number }) {
  return sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer();
}

describe('applyWatermark', () => {
  test('returns a valid image of the same dimensions', async () => {
    const input = await solidPng(64, 64, { r: 10, g: 20, b: 30 });
    const out = await applyWatermark(input);
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(64);
    expect(meta.height).toBe(64);
    expect(meta.format).toBe('png');
  });

  test('actually changes pixels near the watermark (bottom-right), proving text was drawn', async () => {
    const input = await solidPng(128, 128, { r: 5, g: 5, b: 5 });
    const out = await applyWatermark(input);

    const corner = (buf: Buffer) =>
      sharp(buf).extract({ left: 100, top: 100, width: 20, height: 20 }).raw().toBuffer();

    const before = await corner(input);
    const after = await corner(out);
    expect(Buffer.compare(before, after)).not.toBe(0);
  });

  test('leaves a far corner (top-left) visually unaffected — within rounding noise from full-canvas SVG compositing', async () => {
    const input = await solidPng(128, 128, { r: 5, g: 5, b: 5 });
    const out = await applyWatermark(input);

    // The watermark composite adds an alpha channel to the output; strip it so both buffers compare
    // on the same RGB channel count.
    const corner = (buf: Buffer) =>
      sharp(buf).removeAlpha().extract({ left: 0, top: 0, width: 10, height: 10 }).raw().toBuffer();

    const before = await corner(input);
    const after = await corner(out);
    expect(before.length).toBe(after.length);
    // Compositing a same-size (mostly-transparent) SVG layer can shift values by a couple of levels
    // due to alpha/colour-space rounding even where nothing is visibly drawn — not the watermark
    // text itself (that's the large, deliberate change asserted in the test above).
    for (let i = 0; i < before.length; i++) {
      expect(Math.abs(before[i] - after[i])).toBeLessThanOrEqual(3);
    }
  });

  test('embeds an EXIF ImageDescription tag noting AI-generated content', async () => {
    const input = await solidPng(64, 64, { r: 1, g: 2, b: 3 });
    const out = await applyWatermark(input);
    const meta = await sharp(out).metadata();
    expect(meta.exif).toBeDefined();
    const exifText = meta.exif!.toString('latin1');
    expect(exifText).toContain('AI-GENERATED');
  });

  test('the label fits narrow pictures and follows the camera rotation', async () => {
    const tall = await sharp({ create: { width: 300, height: 90, channels: 3, background: '#808080' } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const { data, info } = await sharp(await applyWatermark(tall)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([90, 300]);
    const changed: number[] = [];
    for (let i = 0; i < data.length; i += 3) if (Math.abs(data[i] - 128) > 60) changed.push(((i / 3) % 90));
    expect(Math.min(...changed)).toBeGreaterThan(0);
    expect(Math.max(...changed)).toBeLessThan(89);
  });
});
