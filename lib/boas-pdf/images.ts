import { PDFArray, PDFDict, PDFName, PDFRawStream, PDFRef } from '@cantoo/pdf-lib';
import { BoasInputError, baseName, load, name, type BoasPdfFile } from './core';
import { withDocument } from './render';

interface DecodedImage {
  width: number;
  height: number;
  kind?: number;
  data?: Uint8Array | Uint8ClampedArray;
  bitmap?: unknown;
}

function toRgba({ width, height, kind, data }: DecodedImage): Uint8ClampedArray | null {
  if (!data) return null;
  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  if (kind === 1) {
    const stride = (width + 7) >> 3;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = (data[y * stride + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
        out.fill(value, (y * width + x) * 4, (y * width + x) * 4 + 3);
      }
    }
    return out;
  }
  const step = kind === 2 ? 3 : 4;
  if (data.length < width * height * step) return null;
  for (let pixel = 0; pixel < width * height; pixel++) {
    for (let channel = 0; channel < step; channel++) out[pixel * 4 + channel] = data[pixel * step + channel];
  }
  return out;
}

/** Original JPEG files, when every picture in the document is one. They come out byte for byte. */
async function originalJpegs(file: BoasPdfFile): Promise<Buffer[] | null> {
  const pdf = await load(file);
  const masks = new Set<PDFRef>();
  const images: Array<{ ref: PDFRef; stream: PDFRawStream }> = [];
  for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || String(object.dict.get(name('Subtype'))) !== '/Image') continue;
    images.push({ ref, stream: object });
    for (const key of ['SMask', 'Mask']) {
      const mask = object.dict.get(PDFName.of(key));
      if (mask instanceof PDFRef) masks.add(mask);
    }
  }
  if (masks.size) return null;
  const isJpeg = (dict: PDFDict) => {
    const filter = pdf.context.lookup(dict.get(name('Filter')));
    return String(filter instanceof PDFArray && filter.size() === 1 ? filter.get(0) : filter) === '/DCTDecode' && !dict.has(name('Decode'));
  };
  return images.length && images.every(({ stream }) => isJpeg(stream.dict)) ? images.map(({ stream }) => Buffer.from(stream.contents)) : null;
}

export async function extractImages(file: BoasPdfFile): Promise<Array<{ name: string; data: Buffer }>> {
  const label = (index: number, extension: string) => `${baseName(file.name)}-image-${String(index + 1).padStart(3, '0')}.${extension}`;
  const jpegs = await originalJpegs(file);
  if (jpegs) return jpegs.map((data, index) => ({ name: label(index, 'jpg'), data }));

  const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas, ImageData } = await import('@napi-rs/canvas');
  const images = await withDocument(file, async (document) => {
    const found: Buffer[] = [];
    const seen = new Set<string>();
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { fnArray, argsArray } = await page.getOperatorList();
      for (const [index, operation] of fnArray.entries()) {
        const inline = operation === OPS.paintInlineImageXObject;
        if (!inline && operation !== OPS.paintImageXObject) continue;
        const argument = argsArray[index][0] as string | DecodedImage;
        let image: DecodedImage | null;
        if (typeof argument === 'string') {
          const shared = argument.startsWith('g_');
          const id = shared ? argument : `${number}:${argument}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const store = shared ? page.commonObjs : page.objs;
          image = await new Promise<DecodedImage | null>((resolve) => store.get(argument, resolve as never));
        } else {
          image = argument;
        }
        if (!image?.width) continue;
        const canvas = createCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        if (image.bitmap) {
          context.drawImage(image.bitmap as never, 0, 0);
        } else {
          const rgba = toRgba(image);
          if (!rgba) continue;
          context.putImageData(new ImageData(rgba, image.width, image.height), 0, 0);
        }
        found.push(await canvas.encode('png'));
      }
      page.cleanup();
    }
    return found;
  });
  if (!images.length) throw new BoasInputError(`${file.name} has no pictures in it. To save whole pages as pictures, use PDF to Image.`);
  return images.map((data, index) => ({ name: label(index, 'png'), data }));
}
