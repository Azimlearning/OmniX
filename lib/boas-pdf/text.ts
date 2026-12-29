import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { type BoasPdfFile } from './core';
import { withDocument } from './render';

export interface TextCell {
  x: number;
  right: number;
  text: string;
}

export interface TextLine {
  /** Baseline, measured from the bottom of the visible page. */
  y: number;
  size: number;
  text: string;
  /** Runs separated by a gap too wide to be a space, such as table columns. */
  cells: TextCell[];
}

export interface PageText {
  width: number;
  height: number;
  /** Lines in reading order, as the file stores them. */
  lines: TextLine[];
}

interface Run {
  x: number;
  y: number;
  width: number;
  size: number;
  text: string;
}

function toLine(runs: Run[]): TextLine {
  const sorted = [...runs].sort((a, b) => a.x - b.x);
  const size = Math.max(...sorted.map((run) => run.size));
  const cells: TextCell[] = [];
  for (const run of sorted) {
    const last = cells.at(-1);
    const gap = last ? run.x - last.right : Infinity;
    if (last && gap < size * 1.4) {
      const spaced = gap > size * 0.15 && !/\s$/.test(last.text) && !/^\s/.test(run.text);
      last.text += (spaced ? ' ' : '') + run.text;
      last.right = Math.max(last.right, run.x + run.width);
    } else {
      cells.push({ x: run.x, right: run.x + run.width, text: run.text });
    }
  }
  const tidy = cells.map((cell) => ({ ...cell, text: cell.text.replace(/\s+/g, ' ').trim() })).filter((cell) => cell.text);
  return { y: sorted[0].y, size, cells: tidy, text: tidy.map((cell) => cell.text).join('  ') };
}

const sameLine = (a: Run, b: Run) => Math.abs(a.y - b.y) < Math.max(a.size, b.size) * 0.4;

export async function readPages(file: BoasPdfFile): Promise<PageText[]> {
  return withDocument(file, async (document) => {
    const pages: PageText[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const viewport = page.getViewport({ scale: 1 });
      const [a, b, c, d, e, f] = viewport.transform;
      const content = await page.getTextContent();
      const lines: TextLine[] = [];
      let runs: Run[] = [];
      const flush = () => {
        const line = runs.length ? toLine(runs) : null;
        if (line?.text) lines.push(line);
        runs = [];
      };
      for (const item of content.items as TextItem[]) {
        if (item.str?.trim()) {
          const [, , tc, td, tx, ty] = item.transform as number[];
          const run: Run = {
            x: a * tx + c * ty + e,
            y: viewport.height - (b * tx + d * ty + f),
            width: item.width,
            size: Math.hypot(tc, td) || item.height || 10,
            text: item.str,
          };
          if (runs.length && !sameLine(runs[0], run)) flush();
          runs.push(run);
        }
      }
      flush();
      pages.push({ width: viewport.width, height: viewport.height, lines });
      page.cleanup();
    }
    return pages;
  });
}

export async function extractPageTexts(file: BoasPdfFile): Promise<string[]> {
  return (await readPages(file)).map((page) => page.lines.map((line) => line.text).join('\n'));
}

export async function extractText(file: BoasPdfFile): Promise<string> {
  return (await extractPageTexts(file)).join('\n\n');
}

/** The size most of the text is set in, so larger lines can be recognised as headings. */
export function bodySize(pages: PageText[]): number {
  const weight = new Map<number, number>();
  for (const page of pages) {
    for (const line of page.lines) {
      const size = Math.round(line.size * 2) / 2;
      weight.set(size, (weight.get(size) ?? 0) + line.text.length);
    }
  }
  return [...weight].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 11;
}

/** 1 to 3 for headings, 0 for body text. */
export function headingLevel(line: TextLine, body: number): number {
  if (line.text.length > 140) return 0;
  const ratio = line.size / body;
  if (ratio >= 1.7) return 1;
  if (ratio >= 1.35) return 2;
  if (ratio >= 1.15) return 3;
  return 0;
}

export interface Paragraph {
  level: number;
  bullet: boolean;
  text: string;
}

/** Joins wrapped lines back into paragraphs using the spacing between them. */
export function toParagraphs(page: PageText, body: number): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let previous: TextLine | undefined;
  for (const line of page.lines) {
    const level = headingLevel(line, body);
    const bullet = /^(?:[•◦▪‣·*-]|\d{1,3}[.)])\s+/.test(line.text);
    const last = paragraphs.at(-1);
    const gap = previous ? previous.y - line.y : Infinity;
    const wraps = last && previous && !bullet && last.level === level && line.cells.length === 1 && previous.cells.length === 1
      && gap > 0 && gap < line.size * 1.6 && previous.cells[0].right > page.width * 0.6;
    if (wraps) last.text = /[a-z]-$/.test(last.text) ? last.text.slice(0, -1) + line.text : `${last.text} ${line.text}`;
    else paragraphs.push({ level, bullet, text: line.text });
    previous = line;
  }
  return paragraphs;
}

/** Table rows: cells that share a height, lined up into columns by the space they occupy. */
export function toRows(page: PageText): string[][] {
  const cells = page.lines.flatMap((line) => line.cells.map((cell) => ({ ...cell, y: line.y, size: line.size })));
  cells.sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: Array<typeof cells> = [];
  for (const cell of cells) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - cell.y) < cell.size * 0.4) row.push(cell);
    else rows.push([cell]);
  }

  const bands: Array<{ x: number; right: number }> = [];
  for (const cell of rows.filter((row) => row.length > 1).flat().sort((a, b) => a.x - b.x)) {
    const band = bands.at(-1);
    if (band && cell.x < band.right) band.right = Math.max(band.right, cell.right);
    else bands.push({ x: cell.x, right: cell.right });
  }

  return rows.map((row) => {
    const sorted = [...row].sort((a, b) => a.x - b.x);
    if (sorted.length === 1 && bands.every((band) => sorted[0].right > band.right || band.x > sorted[0].x)) return [sorted[0].text];
    const out: string[] = [];
    let next = 0;
    for (const cell of sorted) {
      const middle = (cell.x + cell.right) / 2;
      const found = bands.findIndex((band) => middle >= band.x && middle <= band.right);
      const column = Math.max(found, next);
      while (out.length < column) out.push('');
      out.push(cell.text);
      next = column + 1;
    }
    return out;
  });
}
