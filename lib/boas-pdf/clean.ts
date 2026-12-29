import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef } from '@cantoo/pdf-lib';
import { inflateSync } from 'zlib';
import { BoasInputError, allDicts, dropUnreachable, load, name, save, type BoasPdfFile } from './core';
import { measureInk, renderPage, withDocument } from './render';

const ACTIVE_ACTIONS = new Set(['/JavaScript', '/Launch', '/SubmitForm', '/ImportData', '/GoToR', '/GoToE', '/Rendition', '/Movie', '/Sound']);

/** Removes everything that can run, phone home or identify the author. Links and form fields stay. */
export async function sanitizePdf(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  delete pdf.context.trailerInfo.Info;
  for (const dict of [...allDicts(pdf)]) {
    dict.delete(name('AA'));
    dict.delete(name('JS'));
    dict.delete(name('Metadata'));
    dict.delete(name('PieceInfo'));
    for (const key of ['A', 'OpenAction', 'Next']) {
      const action = pdf.context.lookup(dict.get(name(key)));
      if (action instanceof PDFDict && ACTIVE_ACTIONS.has(String(action.get(name('S'))))) dict.delete(name(key));
    }
  }
  const names = pdf.context.lookup(pdf.catalog.get(name('Names')));
  if (names instanceof PDFDict) for (const key of ['JavaScript', 'EmbeddedFiles']) names.delete(name(key));
  for (const key of ['AF', 'Collection']) pdf.catalog.delete(name(key));
  const form = pdf.context.lookup(pdf.catalog.get(name('AcroForm')));
  if (form instanceof PDFDict) form.delete(name('XFA'));
  for (const page of pdf.getPages()) {
    const annotations = pdf.context.lookup(page.node.get(name('Annots')));
    if (!(annotations instanceof PDFArray)) continue;
    const kept = annotations.asArray().filter((entry) => {
      const note = pdf.context.lookup(entry);
      return note instanceof PDFDict && ['/Link', '/Widget'].includes(String(note.get(name('Subtype'))));
    });
    if (kept.length) page.node.set(name('Annots'), pdf.context.obj(kept));
    else page.node.delete(name('Annots'));
  }
  dropUnreachable(pdf);
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

/** Removes notes, highlights and links. Form fields stay, because they hold the page's own content. */
export async function removeAnnotations(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  for (const page of pdf.getPages()) {
    const annotations = pdf.context.lookup(page.node.get(name('Annots')));
    if (!(annotations instanceof PDFArray)) continue;
    const fields = annotations.asArray().filter((entry) => {
      const note = pdf.context.lookup(entry);
      return note instanceof PDFDict && String(note.get(name('Subtype'))) === '/Widget';
    });
    if (fields.length) page.node.set(name('Annots'), pdf.context.obj(fields));
    else page.node.delete(name('Annots'));
  }
  dropUnreachable(pdf);
  return save(pdf);
}

function number(dict: PDFDict, key: string): number {
  const value = dict.context.lookup(dict.get(PDFName.of(key)));
  return value instanceof PDFNumber ? value.asNumber() : 0;
}

/** 1, 3 or 0 when the colours are stored in a form that can't be safely re-encoded. */
function channels(dict: PDFDict): number {
  const space = dict.context.lookup(dict.get(PDFName.of('ColorSpace')));
  if (String(space) === '/DeviceRGB' || String(space) === '/CalRGB') return 3;
  if (String(space) === '/DeviceGray' || String(space) === '/CalGray') return 1;
  if (space instanceof PDFArray && String(space.lookup(0)) === '/ICCBased') {
    const profile = space.lookup(1);
    const count = profile instanceof PDFRawStream ? number(profile.dict, 'N') : 0;
    return count === 1 || count === 3 ? count : 0;
  }
  return 0;
}

interface Squeeze {
  quality: number;
  longest: number;
}

async function squeezeImage(stream: PDFRawStream, { quality, longest }: Squeeze): Promise<Uint8Array | null> {
  const { dict } = stream;
  const width = number(dict, 'Width');
  const height = number(dict, 'Height');
  const colours = channels(dict);
  const filter = dict.context.lookup(dict.get(name('Filter')));
  const kind = String(filter instanceof PDFArray && filter.size() === 1 ? filter.get(0) : filter);
  if (!colours || number(dict, 'BitsPerComponent') !== 8 || width * height < 4096) return null;
  if (dict.has(name('Decode')) || dict.has(name('DecodeParms')) || dict.has(name('ImageMask')) || dict.get(name('Mask'))) return null;

  const { default: sharp } = await import('sharp');
  let input;
  if (kind === '/DCTDecode') {
    input = sharp(stream.contents);
    if ((await input.metadata()).channels !== colours) return null;
  } else if (kind === '/FlateDecode') {
    const pixels = inflateSync(stream.contents);
    if (pixels.length < width * height * colours) return null;
    input = sharp(pixels.subarray(0, width * height * colours), { raw: { width, height, channels: colours as 1 | 3 } });
  } else {
    return null;
  }
  const { data, info } = await input
    .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
    .toColourspace(colours === 1 ? 'b-w' : 'srgb')
    .jpeg({ quality, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== colours || data.length >= stream.contents.length * 0.95) return null;
  dict.set(name('Width'), PDFNumber.of(info.width));
  dict.set(name('Height'), PDFNumber.of(info.height));
  dict.set(name('Filter'), name('DCTDecode'));
  return data;
}

/**
 * Levels 1 to 3 only tidy the file and never touch picture quality. From 4 up, photos are
 * re-encoded smaller. The result is never larger than what came in.
 */
export async function compress(file: BoasPdfFile, level = 5): Promise<Buffer> {
  if (!Number.isInteger(level) || level < 1 || level > 9) throw new BoasInputError('Compression level must be from 1 to 9');
  const pdf = await load(file);
  if (level > 3) {
    const step = level - 4;
    const settings = { quality: 82 - step * 9, longest: 2600 - step * 340 };
    for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
      if (!(object instanceof PDFRawStream) || String(object.dict.get(name('Subtype'))) !== '/Image') continue;
      const smaller = await squeezeImage(object, settings).catch(() => null);
      if (smaller) pdf.context.assign(ref, PDFRawStream.of(object.dict, smaller));
    }
  }
  dropUnreachable(pdf);
  const output = await save(pdf);
  return output.length < file.buffer.length ? output : file.buffer;
}

/** Trims white margins, leaving a small even border around whatever is on each page. */
export async function cropMargins(file: BoasPdfFile, border = 12): Promise<Buffer> {
  const pdf = await load(file);
  await withDocument(file, async (document) => {
    const dpi = 72;
    for (const [index, page] of pdf.getPages().entries()) {
      const view = await document.getPage(index + 1);
      const { canvas, viewport } = await renderPage(view, dpi);
      const { box } = measureInk(canvas);
      if (box) {
        const pad = border * viewport.scale;
        const [x0, y0] = viewport.convertToPdfPoint(Math.max(0, box.left - pad), Math.max(0, box.top - pad));
        const [x1, y1] = viewport.convertToPdfPoint(Math.min(viewport.width, box.right + pad), Math.min(viewport.height, box.bottom + pad));
        page.setCropBox(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      }
      view.cleanup();
    }
  });
  return save(pdf);
}

/** Rebuilds the file's index. If the structure is beyond that, saves what can still be drawn. */
export async function repair(file: BoasPdfFile): Promise<Buffer> {
  try {
    const pdf = await load(file);
    if (!pdf.getPageCount()) throw new Error('No pages');
    dropUnreachable(pdf);
    const output = await save(pdf);
    await withDocument({ ...file, buffer: output }, (document) => document.getPage(1));
    return output;
  } catch (error) {
    if (error instanceof BoasInputError && /locked/.test(error.message)) throw error;
  }
  try {
    return await withDocument(file, async (document) => {
      const output = await PDFDocument.create();
      for (let number = 1; number <= document.numPages; number++) {
        const page = await document.getPage(number);
        const { canvas } = await renderPage(page, 200);
        const { width, height } = page.getViewport({ scale: 1 });
        output.addPage([width, height]).drawImage(await output.embedJpg(await canvas.encode('jpeg', 90)), { x: 0, y: 0, width, height });
      }
      return save(output);
    });
  } catch {
    throw new BoasInputError(`${file.name} is too damaged to repair: no pages could be recovered.`);
  }
}

/** Replaces every picture with an empty drawing of the same name, so the page still renders. */
export async function removeImages(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  let removed = 0;
  for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
    if (!(ref instanceof PDFRef) || !(object instanceof PDFRawStream)) continue;
    if (String(object.dict.get(name('Subtype'))) !== '/Image') continue;
    pdf.context.assign(ref, pdf.context.stream('', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 1, 1] }));
    removed++;
  }
  if (!removed) throw new BoasInputError(`${file.name} has no pictures to remove.`);
  dropUnreachable(pdf);
  return save(pdf);
}

/** Refreshes the document details for long-term storage. This is not certified PDF/A. */
export async function archive(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  pdf.setCreator('OmniX');
  if (!pdf.getCreationDate()) pdf.setCreationDate(new Date());
  pdf.setModificationDate(new Date());
  dropUnreachable(pdf);
  return save(pdf);
}
