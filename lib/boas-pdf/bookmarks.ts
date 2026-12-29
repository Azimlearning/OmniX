import { PDFDocument, PDFHexString, PDFName, PDFNumber, type PDFRef } from '@cantoo/pdf-lib';
import { BoasInputError, baseName, load, pick, save, zipFiles, type BoasPdfFile } from './core';
import { withDocument } from './render';

export interface Bookmark {
  title: string;
  /** Zero-based page the bookmark opens. */
  page: number;
}

/** The first level of the bookmark tree, in page order. */
export async function readBookmarks(file: BoasPdfFile): Promise<Bookmark[]> {
  return withDocument(file, async (document) => {
    const bookmarks: Bookmark[] = [];
    for (const entry of (await document.getOutline()) ?? []) {
      const target = typeof entry.dest === 'string' ? await document.getDestination(entry.dest) : entry.dest;
      if (!target?.length) continue;
      const page = typeof target[0] === 'number' ? target[0] : await document.getPageIndex(target[0]).catch(() => -1);
      if (page >= 0 && page < document.numPages) bookmarks.push({ title: entry.title.trim() || `Page ${page + 1}`, page });
    }
    return bookmarks.sort((a, b) => a.page - b.page);
  });
}

function safeTitle(title: string) {
  return title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'section';
}

export async function splitByBookmarks(file: BoasPdfFile): Promise<Buffer> {
  const source = await load(file);
  const total = source.getPageCount();
  // Two bookmarks on one page share a section, named after the first of them.
  const starts = (await readBookmarks(file)).filter((bookmark, index, all) => index === 0 || bookmark.page !== all[index - 1].page);
  if (!starts.length) throw new BoasInputError('This PDF has no bookmarks to split by. Use Split PDF to choose the pages yourself.');
  if (starts[0].page > 0) starts.unshift({ title: 'Front matter', page: 0 });
  const files: Array<{ name: string; data: Buffer }> = [];
  for (const [index, { title, page }] of starts.entries()) {
    const end = starts[index + 1]?.page ?? total;
    const pages = Array.from({ length: end - page }, (_, offset) => page + offset);
    files.push({ name: `${String(index + 1).padStart(2, '0')} ${safeTitle(title)}.pdf`, data: await save(await pick(source, pages)) });
  }
  return zipFiles(files);
}

function writeBookmarks(pdf: PDFDocument, bookmarks: Bookmark[]) {
  const { context } = pdf;
  const outline = context.nextRef();
  const refs: PDFRef[] = bookmarks.map(() => context.nextRef());
  for (const [index, { title, page }] of bookmarks.entries()) {
    const item = context.obj({ Parent: outline, Dest: [pdf.getPage(page).ref, PDFName.of('Fit')] });
    item.set(PDFName.of('Title'), PDFHexString.fromText(title));
    if (index > 0) item.set(PDFName.of('Prev'), refs[index - 1]);
    if (index < refs.length - 1) item.set(PDFName.of('Next'), refs[index + 1]);
    context.assign(refs[index], item);
  }
  context.assign(outline, context.obj({ Type: 'Outlines', First: refs[0], Last: refs[refs.length - 1], Count: PDFNumber.of(refs.length) }));
  pdf.catalog.set(PDFName.of('Outlines'), outline);
  pdf.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

export async function mergePdfs(files: BoasPdfFile[], options: { bookmarks?: boolean } = {}): Promise<Buffer> {
  if (files.length < 2) throw new BoasInputError('Provide at least 2 PDF files to merge');
  const merged = await PDFDocument.create({ updateMetadata: false });
  const bookmarks: Bookmark[] = [];
  for (const file of files) {
    const source = await load(file);
    bookmarks.push({ title: baseName(file.name), page: merged.getPageCount() });
    for (const page of await merged.copyPages(source, source.getPageIndices())) merged.addPage(page);
  }
  if (options.bookmarks) writeBookmarks(merged, bookmarks);
  return save(merged);
}
