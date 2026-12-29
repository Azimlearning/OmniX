import { PDFName } from '@cantoo/pdf-lib';
import { BoasInputError, baseName, dropUnreachable, load, save, type BoasPdfFile } from './core';
import { bodySize, headingLevel, readPages } from './text';

export interface BoasMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  creator?: string;
}

export async function metadata(file: BoasPdfFile): Promise<BoasMetadata> {
  const pdf = await load(file);
  const keywords = pdf.getKeywords()?.split(/\s*[,;]\s*/).filter(Boolean);
  const values: BoasMetadata = {
    title: pdf.getTitle(),
    author: pdf.getAuthor(),
    subject: pdf.getSubject(),
    keywords: keywords?.length ? keywords : undefined,
    creator: pdf.getCreator(),
  };
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as BoasMetadata;
}

export async function setMetadata(file: BoasPdfFile, values: BoasMetadata): Promise<Buffer> {
  const pdf = await load(file);
  if (values.title !== undefined) pdf.setTitle(values.title);
  if (values.author !== undefined) pdf.setAuthor(values.author);
  if (values.subject !== undefined) pdf.setSubject(values.subject);
  if (values.keywords !== undefined) pdf.setKeywords([values.keywords.join(', ')]);
  if (values.creator !== undefined) pdf.setCreator(values.creator);
  // Many files repeat these fields in an XMP block, and readers show that copy first.
  pdf.catalog.delete(PDFName.of('Metadata'));
  dropUnreachable(pdf);
  return save(pdf);
}

/** Removes the information dictionary and every XMP block, and the bytes they were stored in. */
export async function removeMetadata(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await load(file);
  delete pdf.context.trailerInfo.Info;
  for (const key of ['Metadata', 'PieceInfo']) {
    pdf.catalog.delete(PDFName.of(key));
    for (const page of pdf.getPages()) page.node.delete(PDFName.of(key));
  }
  dropUnreachable(pdf);
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

function slug(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80);
}

export async function suggestPdfFileName(file: BoasPdfFile): Promise<string> {
  const title = slug((await metadata(file)).title ?? '');
  if (title && title !== 'untitled') return `${title}.pdf`;
  const pages = await readPages(file);
  const lines = pages[0]?.lines ?? [];
  const body = bodySize(pages);
  const heading = lines.filter((line) => headingLevel(line, body)).sort((a, b) => b.size - a.size)[0] ?? lines[0];
  return `${slug(heading?.text ?? '') || slug(baseName(file.name)) || 'document'}.pdf`;
}

export async function tableOfContents(file: BoasPdfFile): Promise<Buffer> {
  const pages = await readPages(file);
  if (!pages.some((page) => page.lines.length)) throw new BoasInputError('This PDF has no readable text. Run OCR on it first.');
  const body = bodySize(pages);
  const entries = pages.map((page, index) => {
    const heading = page.lines.find((line) => headingLevel(line, body)) ?? page.lines[0];
    return `${index + 1}. ${heading?.text.slice(0, 120) ?? 'Untitled page'} (page ${index + 1})`;
  });
  return Buffer.from(`# Table of contents\n\n${entries.join('\n')}\n`, 'utf8');
}
