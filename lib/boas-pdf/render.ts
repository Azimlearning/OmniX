import type { Canvas } from '@napi-rs/canvas';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/types/src/display/api';
import { BoasInputError, LOCKED_MESSAGE, baseName, type BoasPdfFile } from './core';
import { packageDir } from './packages';

/** Opens a document for reading or drawing and always frees it, even when `read` throws. */
export async function withDocument<T>(file: BoasPdfFile, read: (document: PDFDocumentProxy) => Promise<T>): Promise<T> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const dir = packageDir('pdfjs-dist');
  const task = pdfjs.getDocument({
    data: new Uint8Array(file.buffer),
    // Character maps, fonts and image decoders are read from disk: no network, no browser worker.
    cMapUrl: `${dir}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${dir}/standard_fonts/`,
    wasmUrl: `${dir}/wasm/`,
    useWorkerFetch: false,
    verbosity: 0,
  });
  let document: PDFDocumentProxy;
  try {
    document = await task.promise;
  } catch (error) {
    await task.destroy().catch(() => undefined);
    if (error instanceof Error && error.name === 'PasswordException') throw new BoasInputError(`${file.name}: ${LOCKED_MESSAGE}`);
    throw new BoasInputError(`${file.name} could not be read as a PDF. It may be damaged: try Repair PDF.`);
  }
  try {
    return await read(document);
  } finally {
    await task.destroy();
  }
}

// About 34 megapixels. A poster-sized page at full resolution would otherwise exhaust memory.
const MAX_PIXELS = 34_000_000;

export async function renderPage(page: PDFPageProxy, dpi: number) {
  const { createCanvas } = await import('@napi-rs/canvas');
  let viewport = page.getViewport({ scale: dpi / 72 });
  const pixels = viewport.width * viewport.height;
  if (pixels > MAX_PIXELS) viewport = page.getViewport({ scale: (dpi / 72) * Math.sqrt(MAX_PIXELS / pixels) });
  const canvas: Canvas = createCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)));
  await page.render({ canvas: canvas as never, viewport, background: 'white' }).promise;
  return { canvas, viewport };
}

/** Share of the page covered by visible marks, plus the box around them in viewport pixels. */
export function measureInk(canvas: Canvas) {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  let marks = 0;
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (data[at] > 235 && data[at + 1] > 235 && data[at + 2] > 235) continue;
      marks++;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return { share: marks / (width * height), box: marks ? { left, top, right: right + 1, bottom: bottom + 1 } : null };
}

// Scanner dust covers less than this share of an otherwise empty sheet.
const BLANK_SHARE = 0.0005;

/** One flag per page. A page counts as blank only when it has no text and nothing visible on it. */
export async function findBlankPages(file: BoasPdfFile): Promise<boolean[]> {
  return withDocument(file, async (document) => {
    const blank: boolean[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      if (items.some((item) => 'str' in item && item.str.trim())) blank.push(false);
      else blank.push(measureInk((await renderPage(page, 50)).canvas).share < BLANK_SHARE);
      page.cleanup();
    }
    return blank;
  });
}

export type ImageFormat = 'png' | 'jpeg' | 'webp';

export async function encode(canvas: Canvas, format: ImageFormat, quality = 88): Promise<Buffer> {
  if (format === 'png') {
    // The canvas's own PNG writer gives the same pixels but takes about five times as long.
    const { default: sharp } = await import('sharp');
    // Copied, because data() is the canvas's own memory and may be freed while sharp is still reading.
    const pixels = Buffer.from(canvas.data());
    return sharp(pixels, { raw: { width: canvas.width, height: canvas.height, channels: 4 } }).removeAlpha().png().toBuffer();
  }
  return canvas.encode(format, quality);
}

const PAGES_AT_ONCE = 4;

export async function pdfToImages(
  file: BoasPdfFile,
  options: { format?: ImageFormat; dpi?: number } = {},
): Promise<Array<{ name: string; data: Buffer }>> {
  const format = options.format ?? 'png';
  const dpi = options.dpi ?? 150;
  if (!Number.isFinite(dpi) || dpi < 36 || dpi > 600) throw new BoasInputError('Resolution must be between 36 and 600 DPI');
  return withDocument(file, async (document) => {
    const images: Array<Promise<{ name: string; data: Buffer }>> = [];
    const digits = String(document.numPages).length;
    for (let number = 1; number <= document.numPages; number++) {
      // Saving happens beside the drawing, a few pages at a time so memory stays level.
      await images.at(-PAGES_AT_ONCE);
      const page = await document.getPage(number);
      const { canvas } = await renderPage(page, dpi);
      const name = `${baseName(file.name)}-page-${String(number).padStart(digits, '0')}.${format === 'jpeg' ? 'jpg' : format}`;
      images.push(encode(canvas, format).then((data) => ({ name, data })));
      page.cleanup();
    }
    return Promise.all(images);
  });
}
