import { TextRenderingMode, degrees } from '@cantoo/pdf-lib';
import { createRequire } from 'module';
import { dirname } from 'path';
import type { Worker } from 'tesseract.js';
import { load, pageFrame, save, type BoasPdfFile } from './core';
import { drawable, fontFor } from './fonts';
import { renderPage, withDocument } from './render';

const requireForBoas = createRequire(import.meta.url);

export interface OcrWord {
  text: string;
  /** Pixels in the image that was read, measured from the top left. */
  box: { x0: number; y0: number; x1: number; y1: number };
}

export const OCR_DPI = 200;

/** Runs `use` with an English reader loaded from disk. Nothing is downloaded or cached. */
export async function withReader<T>(use: (read: (image: Buffer) => Promise<OcrWord[]>) => Promise<T>): Promise<T> {
  const { createWorker } = await import('tesseract.js');
  let worker: Worker | undefined;
  const start = async () => {
    worker ??= await createWorker('eng', 1, {
      langPath: `${dirname(requireForBoas.resolve('@tesseract.js-data/eng/package.json')).replaceAll('\\', '/')}/4.0.0_best_int`,
      cacheMethod: 'none',
      gzip: true,
    });
    return worker;
  };
  try {
    return await use(async (image) => {
      const { data } = await (await start()).recognize(image, {}, { blocks: true });
      return (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines.flatMap((line) =>
        line.words.filter((word) => word.text.trim() && word.confidence > 30).map((word) => ({ text: word.text, box: word.bbox })),
      )));
    });
  } finally {
    await worker?.terminate();
  }
}

/**
 * Adds an invisible, selectable text layer to pages that are only pictures of text. Pages that
 * already have text are left as they are, so running this twice does no harm.
 */
export async function ocrPdf(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  const layers = await withDocument(file, (document) => withReader(async (read) => {
    const found: Array<{ words: OcrWord[]; width: number } | null> = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      if (items.some((item) => 'str' in item && item.str.trim())) {
        found.push(null);
      } else {
        const { canvas } = await renderPage(page, OCR_DPI);
        found.push({ words: await read(await canvas.encode('png')), width: canvas.width });
      }
      page.cleanup();
    }
    return found;
  }));

  const font = await fontFor(pdf, layers.flatMap((layer) => layer?.words.map((word) => word.text) ?? []).join(''));
  for (const [index, page] of pdf.getPages().entries()) {
    const layer = layers[index];
    if (!layer?.words.length) continue;
    const frame = pageFrame(page);
    const scale = frame.width / layer.width;
    for (const { text, box } of layer.words) {
      const label = drawable(font, text);
      page.drawText(label, {
        ...frame.point(box.x0 * scale, frame.height - box.y1 * scale),
        size: ((box.x1 - box.x0) * scale) / Math.max(font.widthOfTextAtSize(label, 1), 0.1),
        font,
        renderMode: TextRenderingMode.Invisible,
        rotate: degrees(frame.angle),
      });
    }
  }
  return save(pdf);
}
