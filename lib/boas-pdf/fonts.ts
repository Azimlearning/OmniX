import { StandardFonts, type PDFDocument, type PDFFont } from '@cantoo/pdf-lib';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { BoasInputError } from './core';
import { packageDir } from './packages';

// Characters the built-in Helvetica can write (Windows-1252).
const WIN_ANSI = /^[\n\r\t\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;

const fontFiles = new Map<string, Promise<Buffer>>();

function liberation(bold: boolean): Promise<Buffer> {
  const file = bold ? 'LiberationSans-Bold.ttf' : 'LiberationSans-Regular.ttf';
  let loading = fontFiles.get(file);
  if (!loading) {
    loading = readFile(join(packageDir('pdfjs-dist'), 'standard_fonts', file));
    fontFiles.set(file, loading);
  }
  return loading;
}

/**
 * Picks a font able to write `text`. Helvetica covers Western European text and adds almost no
 * weight. Anything else embeds the characters used from Liberation Sans, which adds Greek,
 * Cyrillic, Vietnamese and most other Latin alphabets.
 */
export async function fontFor(pdf: PDFDocument, text: string, options: { bold?: boolean } = {}): Promise<PDFFont> {
  if (WIN_ANSI.test(text)) return pdf.embedFont(options.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
  const fontkit = await import('fontkit');
  pdf.registerFontkit(fontkit as never);
  return pdf.embedFont(await liberation(options.bold ?? false), { subset: true });
}

/** Characters the chosen font has no drawing for. */
export function missingCharacters(font: PDFFont, text: string): string[] {
  const known = new Set(font.getCharacterSet());
  return [...new Set(text)].filter((char) => !/\s/.test(char) && !known.has(char.codePointAt(0)!));
}

/** For stamps, where silently dropping a character would change what the person asked for. */
export function requireDrawable(font: PDFFont, text: string): void {
  const missing = missingCharacters(font, text);
  if (missing.length) {
    throw new BoasInputError(`These characters can't be drawn yet: ${missing.slice(0, 8).join(' ')}. Latin, Greek and Cyrillic text works.`);
  }
}

/** For long documents, where one unsupported emoji should not stop the whole conversion. */
export function drawable(font: PDFFont, text: string): string {
  const missing = new Set(missingCharacters(font, text));
  return missing.size ? [...text].map((char) => (missing.has(char) ? '?' : char)).join('') : text;
}
