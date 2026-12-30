import type { Canvas } from '@napi-rs/canvas';
import { PDFDocument } from '@cantoo/pdf-lib';
import type { TextItem, TextStyle } from 'pdfjs-dist/types/src/display/api';
import { BoasInputError, dropUnreachable, load, name, type BoasPdfFile } from './core';
import { OCR_DPI, withReader, type OcrWord } from './ocr';
import { encode, renderPage, withDocument } from './render';

type PageViewport = Awaited<ReturnType<typeof renderPage>>['viewport'];
type Quad = Array<[number, number]>;

/** Matches a term even when the page wraps it over two lines or splits it into pieces. */
function toPattern(term: string): string {
  return term.trim().split(/\s+/)
    .map((word) => [...word].map((char) => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(?:-\\n)?'))
    .join('\\s*');
}

type Hit = Array<{ item: TextItem; from: number; to: number }>;

function findText(items: TextItem[], pattern: RegExp): Hit[] {
  let text = '';
  const owner: Array<{ item: TextItem; at: number }> = [];
  for (const item of items) {
    if (item.str === undefined) continue;
    for (let at = 0; at < item.str.length; at++) owner.push({ item, at });
    text += item.str;
    if (item.hasEOL) {
      owner.push({ item, at: item.str.length });
      text += '\n';
    }
  }
  return [...text.matchAll(pattern)].map((match) => {
    const spans = new Map<TextItem, { from: number; to: number }>();
    for (let index = match.index; index < match.index + match[0].length; index++) {
      const { item, at } = owner[index];
      const span = spans.get(item);
      if (span) span.to = at + 1;
      else spans.set(item, { from: at, to: at + 1 });
    }
    return [...spans].map(([item, span]) => ({ item, ...span }));
  });
}

function textBoxes(hits: Hit[], styles: Record<string, TextStyle>, viewport: PageViewport, canvas: Canvas): Quad[] {
  const context = canvas.getContext('2d');
  const boxes: Quad[] = [];
  for (const hit of hits) {
    for (const { item, from, to } of hit) {
      const [a, b, c, d, e, f] = item.transform as number[];
      const size = Math.hypot(c, d) || item.height || 10;
      const run = Math.hypot(a, b) || size;
      // Letter widths come from a stand-in font, scaled to the width the file says the run takes.
      context.font = `100px ${styles[item.fontName]?.fontFamily ?? 'sans-serif'}`;
      const whole = context.measureText(item.str).width || 1;
      const start = (context.measureText(item.str.slice(0, from)).width / whole) * item.width - size * 0.2;
      const end = (context.measureText(item.str.slice(0, to)).width / whole) * item.width + size * 0.2;
      const corner = (along: number, up: number) =>
        viewport.convertToViewportPoint(e + (a / run) * along + (c / size) * up, f + (b / run) * along + (d / size) * up) as [number, number];
      boxes.push([corner(start, -size * 0.32), corner(end, -size * 0.32), corner(end, size * 1.02), corner(start, size * 1.02)]);
    }
  }
  return boxes;
}

function wordBoxes(words: OcrWord[], pattern: RegExp): Quad[] {
  const owner: OcrWord[] = [];
  let text = '';
  for (const word of words) {
    for (let index = 0; index <= word.text.length; index++) owner.push(word);
    text += `${word.text} `;
  }
  const hit = new Set<OcrWord>();
  for (const match of text.matchAll(pattern)) {
    for (let index = match.index; index < match.index + match[0].length; index++) hit.add(owner[index]);
  }
  return [...hit].map(({ box: { x0, y0, x1, y1 } }) => [[x0 - 3, y0 - 3], [x1 + 3, y0 - 3], [x1 + 3, y1 + 3], [x0 - 3, y1 + 3]]);
}

/**
 * Removes every occurrence of the terms for good.
 *
 * A page with a match is replaced by a picture of itself with the matches blacked out, so the
 * words are gone from the file rather than hidden under a box. Pages without a match keep their
 * text. Pages that are only pictures are read with OCR first.
 */
export async function redactText(file: BoasPdfFile, terms: string[]): Promise<Buffer> {
  const patterns = terms.map((term) => term.trim()).filter(Boolean).map(toPattern);
  if (!patterns.length) throw new BoasInputError('Provide at least one redaction term');
  const pattern = new RegExp(patterns.join('|'), 'giu');
  const source = await load(file);

  const replaced = await withDocument(file, (document) => withReader(async (read) => {
    const pages = new Map<number, { image: Buffer; width: number; height: number }>();
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      const items = content.items as TextItem[];
      const hasText = items.some((item) => item.str?.trim());
      const hits = hasText ? findText(items, pattern) : [];
      // Drawing is the slow part, and a page of text without the words needs none.
      if (hasText && !hits.length) {
        page.cleanup();
        continue;
      }
      const { canvas, viewport } = await renderPage(page, OCR_DPI);
      const boxes = hasText
        ? textBoxes(hits, content.styles, viewport, canvas)
        : wordBoxes(await read(await encode(canvas, 'png')), pattern);
      if (boxes.length) {
        const context = canvas.getContext('2d');
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalAlpha = 1;
        context.fillStyle = '#000000';
        for (const [first, ...rest] of boxes) {
          context.beginPath();
          context.moveTo(...first);
          for (const point of rest) context.lineTo(...point);
          context.closePath();
          context.fill();
        }
        const { width, height } = page.getViewport({ scale: 1 });
        pages.set(number - 1, { image: await canvas.encode('jpeg', 90), width, height });
      }
      page.cleanup();
    }
    return pages;
  }));
  if (!replaced.size) throw new BoasInputError(`${file.name}: none of those words were found, so nothing was redacted. Check the spelling.`);

  // Notes and links can hold the same words, and can point back at the page being replaced.
  for (const page of source.getPages()) {
    for (const key of ['Annots', 'AA', 'Metadata', 'PieceInfo', 'B']) page.node.delete(name(key));
  }
  const output = await PDFDocument.create({ updateMetadata: false });
  const kept = source.getPageIndices().filter((index) => !replaced.has(index));
  const copies = await output.copyPages(source, kept);
  for (const index of source.getPageIndices()) {
    const swap = replaced.get(index);
    if (swap) {
      const image = await output.embedJpg(swap.image);
      output.addPage([swap.width, swap.height]).drawImage(image, { x: 0, y: 0, width: swap.width, height: swap.height });
    } else {
      output.addPage(copies[kept.indexOf(index)]);
    }
  }
  await output.flush();
  dropUnreachable(output);
  return Buffer.from(await output.save({ useObjectStreams: true }));
}
