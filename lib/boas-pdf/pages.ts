import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import { BoasInputError, baseName, load, name, pageFrame, pick, save, uprightMatrix, zipFiles, type BoasPdfFile } from './core';
import { findBlankPages } from './render';

export async function rotate(file: BoasPdfFile, angle: number): Promise<Buffer> {
  if (!Number.isFinite(angle) || angle % 90 !== 0) throw new BoasInputError('Rotate by a multiple of 90 degrees');
  const pdf = await load(file);
  for (const page of pdf.getPages()) page.setRotation(degrees((((page.getRotation().angle + angle) % 360) + 360) % 360));
  return save(pdf);
}

export async function autoRotate(file: BoasPdfFile, target: 'portrait' | 'landscape' = 'portrait'): Promise<Buffer> {
  const pdf = await load(file);
  for (const page of pdf.getPages()) {
    const { width, height, angle } = pageFrame(page);
    if (width !== height && (width > height) !== (target === 'landscape')) page.setRotation(degrees((angle + 90) % 360));
  }
  return save(pdf);
}

export function parsePageRange(input: string, totalPages: number): number[] {
  const pages = new Set<number>();
  for (const part of input.split(',').map((value) => value.trim()).filter(Boolean)) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) throw new BoasInputError(`Invalid page range: ${part}`);
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > totalPages) throw new BoasInputError(`Page range ${part} is outside 1-${totalPages}`);
    for (let page = start; page <= end; page++) pages.add(page);
  }
  if (!pages.size) throw new BoasInputError('Provide at least one page');
  return [...pages].sort((a, b) => a - b);
}

/** Page numbers, or the text a person typed such as "1,3-5". */
export type PageSelection = number[] | string;

function selectPages(selection: PageSelection, total: number): number[] {
  if (typeof selection === 'string') return parsePageRange(selection, total);
  const pages = selection;
  if (!pages.length || pages.some((page) => !Number.isInteger(page) || page < 1 || page > total)) {
    throw new BoasInputError(`Pages must be between 1 and ${total}`);
  }
  return pages;
}

export async function reorder(file: BoasPdfFile, order: number[]): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (order.length !== total || new Set(order).size !== total || order.some((page) => !Number.isInteger(page) || page < 1 || page > total)) {
    throw new BoasInputError(`Provide every page exactly once (1-${total})`);
  }
  return save(await pick(source, order.map((page) => page - 1)));
}

export async function reversePages(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  return save(await pick(source, source.getPageIndices().reverse()));
}

export async function removePages(file: BoasPdfFile, pagesToRemove: PageSelection): Promise<Buffer> {
  const source = await load(file);
  const remove = new Set(selectPages(pagesToRemove, source.getPageCount()));
  const keep = source.getPageIndices().filter((index) => !remove.has(index + 1));
  if (!keep.length) throw new BoasInputError('A PDF must keep at least one page');
  return save(await pick(source, keep));
}

export async function extractPages(file: BoasPdfFile, pagesToExtract: PageSelection): Promise<Buffer> {
  const source = await load(file);
  return save(await pick(source, selectPages(pagesToExtract, source.getPageCount()).map((page) => page - 1)));
}

export async function duplicatePages(file: BoasPdfFile, pagesToDuplicate: PageSelection): Promise<Buffer> {
  const source = await load(file);
  const twice = new Set(selectPages(pagesToDuplicate, source.getPageCount()));
  return save(await pick(source, source.getPageIndices().flatMap((index) => (twice.has(index + 1) ? [index, index] : [index]))));
}

export async function addBlankPages(file: BoasPdfFile, count: number, afterPage?: number): Promise<Buffer> {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new BoasInputError('Blank page count must be between 1 and 100');
  const pdf = await load(file);
  const total = pdf.getPageCount();
  const after = afterPage ?? total;
  if (!Number.isInteger(after) || after < 0 || after > total) throw new BoasInputError(`Insert after a page between 0 and ${total}`);
  const { width, height } = pageFrame(pdf.getPage(Math.max(0, after - 1)));
  for (let index = 0; index < count; index++) pdf.insertPage(after, [width, height]);
  return save(pdf);
}

export async function removeBlankPages(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const blank = await findBlankPages(file);
  const keep = source.getPageIndices().filter((index) => !blank[index]);
  if (!keep.length) throw new BoasInputError('Every page in this PDF is blank, so there is nothing to keep');
  return save(keep.length === blank.length ? source : await pick(source, keep));
}

async function parts(source: PDFDocument, groups: number[][], label: (index: number) => string) {
  const files: Array<{ name: string; data: Buffer }> = [];
  for (const [index, group] of groups.entries()) files.push({ name: label(index), data: await save(await pick(source, group)) });
  return zipFiles(files);
}

const span = (from: number, to: number) => Array.from({ length: to - from }, (_, offset) => from + offset);

export async function split(file: BoasPdfFile, splitAfterPages: PageSelection): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (total < 2) throw new BoasInputError('This PDF has only one page, so there is nothing to split');
  const points = [...new Set(selectPages(splitAfterPages, total))].sort((a, b) => a - b);
  if (points.at(-1)! >= total) {
    throw new BoasInputError(`Split after a page between 1 and ${total - 1}`);
  }
  const edges = [0, ...points, total];
  return parts(source, points.concat(total).map((_, index) => span(edges[index], edges[index + 1])), (index) => `${baseName(file.name)}-part-${index + 1}.pdf`);
}

/** Export only the requested inclusive page ranges, one PDF per range. */
export async function splitRanges(file: BoasPdfFile, ranges: Array<{ from: number; to: number }>): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  if (!Array.isArray(ranges) || !ranges.length || ranges.some((range) => !Number.isInteger(range?.from) || !Number.isInteger(range?.to) || range.from < 1 || range.to < range.from || range.to > total)) {
    throw new BoasInputError(`Each range must be between 1 and ${total}`);
  }
  return parts(source, ranges.map(({ from, to }) => span(from - 1, to)), (index) => `${baseName(file.name)}-pages-${ranges[index].from}-${ranges[index].to}.pdf`);
}

/**
 * Splits into the fewest consecutive parts that each fit the limit. The number of pages that fits
 * is searched for by doubling and halving, so a long document needs a handful of trial saves
 * instead of one per page.
 */
export async function splitBySize(file: BoasPdfFile, maxMegabytes: number): Promise<Buffer> {
  if (!Number.isFinite(maxMegabytes) || maxMegabytes <= 0 || maxMegabytes > 100) throw new BoasInputError('Maximum size must be between 0 and 100 MB');
  const limit = maxMegabytes * 1024 * 1024;
  const source = await load(file);
  const total = source.getPageCount();
  const files: Array<{ name: string; data: Buffer }> = [];
  let start = 0;
  let guess = total;
  while (start < total) {
    const build = async (count: number) => save(await pick(source, span(start, start + count)));
    const left = total - start;
    let count = Math.min(guess, left);
    let data = await build(count);
    let fits = 0;
    let fitting: Buffer | undefined;
    let tooMany = left + 1;
    for (;;) {
      if (data.length <= limit || count === 1) {
        fits = count;
        fitting = data;
      } else {
        tooMany = count;
      }
      if (tooMany - fits <= 1) break;
      // Aim from the average page weight just measured, kept inside the range still in doubt.
      const estimate = Math.floor((limit / data.length) * count);
      const middle = Math.floor((fits + tooMany) / 2);
      count = Math.min(tooMany - 1, Math.max(fits + 1, Math.abs(estimate - middle) < (tooMany - fits) / 2 ? estimate : middle));
      if (count === fits) count = fits + 1;
      data = await build(count);
    }
    files.push({ name: `${baseName(file.name)}-part-${files.length + 1}.pdf`, data: fitting! });
    start += fits;
    guess = fits;
  }
  return zipFiles(files);
}

/** Splits a batch scan or export wherever a blank separator sheet appears. */
export async function autoSplit(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const blank = await findBlankPages(file);
  const groups: number[][] = [];
  let open = false;
  for (const index of source.getPageIndices()) {
    if (blank[index]) open = false;
    else if (open) groups.at(-1)!.push(index);
    else {
      groups.push([index]);
      open = true;
    }
  }
  if (!groups.length) throw new BoasInputError('Every page in this PDF is blank, so there is nothing to split');
  return parts(source, groups, (index) => `${baseName(file.name)}-auto-part-${index + 1}.pdf`);
}

/** Embeds pages the way a reader shows them: cropped, and turned upright. */
export async function embedUpright(pdf: PDFDocument, source: PDFDocument, indices = source.getPageIndices()) {
  const pages = indices.map((index) => source.getPage(index));
  // A completely empty page has no content entry, which the embedder refuses.
  for (const page of pages) if (!page.node.has(name('Contents'))) page.node.set(name('Contents'), source.context.register(source.context.stream('')));
  const embedded = await pdf.embedPages(
    pages,
    pages.map((page) => {
      const box = page.getCropBox();
      return { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height };
    }),
    pages.map(uprightMatrix),
  );
  return embedded.map((page, index) => ({ page, ...pageFrame(pages[index]) }));
}

export async function scalePages(file: BoasPdfFile, scale: number): Promise<Buffer> {
  if (!Number.isFinite(scale) || scale <= 0 || scale > 4) throw new BoasInputError('Scale must be greater than 0 and no more than 4');
  const output = await PDFDocument.create({ updateMetadata: false });
  for (const { page, width, height } of await embedUpright(output, await load(file))) {
    output.addPage([width, height]).drawPage(page, { x: (width * (1 - scale)) / 2, y: (height * (1 - scale)) / 2, xScale: scale, yScale: scale });
  }
  return save(output);
}

export async function multiPageLayout(file: BoasPdfFile, columns = 2, rows = 2, margin = 18): Promise<Buffer> {
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns * rows > 16) {
    throw new BoasInputError('Layout must contain between 1 and 16 slots');
  }
  const output = await PDFDocument.create({ updateMetadata: false });
  const sheets = await embedUpright(output, await load(file));
  const { width, height } = sheets[0];
  const slotWidth = (width - margin * (columns + 1)) / columns;
  const slotHeight = (height - margin * (rows + 1)) / rows;
  if (slotWidth <= 0 || slotHeight <= 0) throw new BoasInputError('The margin leaves no room for the pages');
  for (let offset = 0; offset < sheets.length; offset += columns * rows) {
    const target = output.addPage([width, height]);
    for (const [slot, sheet] of sheets.slice(offset, offset + columns * rows).entries()) {
      const factor = Math.min(slotWidth / sheet.width, slotHeight / sheet.height);
      const row = Math.floor(slot / columns);
      target.drawPage(sheet.page, {
        x: margin + (slot % columns) * (slotWidth + margin) + (slotWidth - sheet.width * factor) / 2,
        y: height - (row + 1) * (slotHeight + margin) + (slotHeight - sheet.height * factor) / 2,
        xScale: factor,
        yScale: factor,
      });
    }
  }
  return save(output);
}

export async function overlayPdf(file: BoasPdfFile, overlay: BoasPdfFile, opacity = 1): Promise<Buffer> {
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw new BoasInputError('Overlay opacity must be between 0 and 1');
  const pdf = await load(file);
  const layers = await embedUpright(pdf, await load(overlay));
  for (const [index, page] of pdf.getPages().entries()) {
    const layer = layers[Math.min(index, layers.length - 1)];
    const frame = pageFrame(page);
    page.drawPage(layer.page, {
      ...frame.point(0, 0),
      xScale: frame.width / layer.width,
      yScale: frame.height / layer.height,
      rotate: degrees(frame.angle),
      opacity,
    });
  }
  return save(pdf);
}
