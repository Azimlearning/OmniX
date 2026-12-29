import { PDFDocument, degrees, rgb, type PDFImage } from '@cantoo/pdf-lib';
import { BoasInputError, baseName, load, pageFrame, save, type BoasPdfFile } from './core';
import { fontFor, requireDrawable } from './fonts';

export async function watermark(file: BoasPdfFile, text: string): Promise<Buffer> {
  if (!text.trim()) throw new BoasInputError('Watermark text is required');
  const pdf = await load(file);
  const font = await fontFor(pdf, text, { bold: true });
  requireDrawable(font, text);
  for (const page of pdf.getPages()) {
    const frame = pageFrame(page);
    const slope = Math.atan2(frame.height, frame.width);
    // Fill about two thirds of the diagonal, whatever the page size or the length of the text.
    const size = Math.min(140, (Math.hypot(frame.width, frame.height) * 0.66) / font.widthOfTextAtSize(text, 1));
    const half = font.widthOfTextAtSize(text, size) / 2;
    const drop = size * 0.35;
    page.drawText(text, {
      ...frame.point(
        frame.width / 2 - Math.cos(slope) * half + Math.sin(slope) * drop,
        frame.height / 2 - Math.sin(slope) * half - Math.cos(slope) * drop,
      ),
      size,
      font,
      color: rgb(0.45, 0.45, 0.45),
      opacity: 0.35,
      rotate: degrees((slope * 180) / Math.PI + frame.angle),
    });
  }
  return save(pdf);
}

/** Draw regular horizontal text onto every page. Unlike a watermark, this does not rotate or fade it. */
export async function addText(file: BoasPdfFile, text: string, options: { x?: number; y?: number; size?: number } = {}): Promise<Buffer> {
  if (!text.trim()) throw new BoasInputError('Text is required');
  const { x = 36, y = 36, size = 12 } = options;
  if (![x, y, size].every(Number.isFinite) || size < 4 || size > 144) throw new BoasInputError('Use valid coordinates and a text size from 4 to 144');
  const pdf = await load(file);
  const font = await fontFor(pdf, text);
  requireDrawable(font, text);
  for (const page of pdf.getPages()) {
    const frame = pageFrame(page);
    page.drawText(text, { ...frame.point(x, y), size, font, color: rgb(0, 0, 0), rotate: degrees(frame.angle) });
  }
  return save(pdf);
}

/** Stamp the source filename on every page, a common paper-batch identification operation. */
export async function addFileName(file: BoasPdfFile): Promise<Buffer> {
  return addText(file, baseName(file.name), { x: 36, y: 18, size: 9 });
}

/** `position` counts like a phone keypad: 1 is top left, 5 the centre, 9 bottom right. */
export async function addPageNumbers(file: BoasPdfFile, startingNumber = 1, position = 8): Promise<Buffer> {
  if (!Number.isInteger(startingNumber)) throw new BoasInputError('The starting number must be a whole number');
  if (!Number.isInteger(position) || position < 1 || position > 9) throw new BoasInputError('Position must be from 1 to 9');
  const pdf = await load(file);
  const font = await fontFor(pdf, '0123456789-');
  const size = 10;
  const margin = 24;
  const column = (position - 1) % 3;
  const row = Math.floor((position - 1) / 3);
  for (const [index, page] of pdf.getPages().entries()) {
    const label = String(startingNumber + index);
    const frame = pageFrame(page);
    const width = font.widthOfTextAtSize(label, size);
    const x = [margin, (frame.width - width) / 2, frame.width - margin - width][column];
    const y = [frame.height - margin - size * 0.7, (frame.height - size * 0.7) / 2, margin][row];
    page.drawText(label, { ...frame.point(x, y), size, font, color: rgb(0, 0, 0), rotate: degrees(frame.angle) });
  }
  return save(pdf);
}

/** Embeds by what the bytes are. Browsers often send no type, or the wrong one. */
export async function embedImage(pdf: PDFDocument, image: BoasPdfFile): Promise<PDFImage> {
  const { buffer } = image;
  if (buffer[0] === 0x89 && buffer[1] === 0x50) return pdf.embedPng(buffer);
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    // Phone photos store sideways pixels plus a "turn me" note that PDF readers ignore.
    const { default: sharp } = await import('sharp');
    const { orientation = 1 } = await sharp(buffer).metadata();
    return pdf.embedJpg(orientation > 1 ? await sharp(buffer).rotate().jpeg({ quality: 92 }).toBuffer() : buffer);
  }
  try {
    const { default: sharp } = await import('sharp');
    return await pdf.embedPng(await sharp(buffer).rotate().png().toBuffer());
  } catch {
    throw new BoasInputError(`${image.name} is not an image that can be read. Use PNG, JPEG, WebP, GIF, TIFF or AVIF.`);
  }
}

/** Place an image on every page at a predictable point-based size. */
export async function addImage(file: BoasPdfFile, imageFile: BoasPdfFile, options: { x?: number; y?: number; scale?: number } = {}): Promise<Buffer> {
  const { x = 36, y = 36, scale = 0.25 } = options;
  if (![x, y, scale].every(Number.isFinite) || scale <= 0 || scale > 4) throw new BoasInputError('Use valid image coordinates and a scale from 1% to 400%');
  const pdf = await load(file);
  const image = await embedImage(pdf, imageFile);
  const { width, height } = image.scale(scale);
  for (const page of pdf.getPages()) {
    const frame = pageFrame(page);
    page.drawImage(image, { ...frame.point(x, y), width, height, rotate: degrees(frame.angle) });
  }
  return save(pdf);
}

export async function imagesToPdf(files: BoasPdfFile[]): Promise<Buffer> {
  if (!files.length) throw new BoasInputError('Provide at least one image');
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const image = await embedImage(pdf, file);
    pdf.addPage([image.width, image.height]).drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  return save(pdf);
}
