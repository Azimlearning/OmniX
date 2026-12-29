import {
  EncryptedPDFError,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRef,
  PDFStream,
  type PDFObject,
  type PDFPage,
} from '@cantoo/pdf-lib';
import JSZip from 'jszip';

/** The internal, deployment-safe PDF engine. It never makes network calls. */
export interface BoasPdfFile {
  name: string;
  buffer: Buffer;
  mimeType?: string;
}

/** Something the person can fix (wrong password, page out of range). Routes answer 422, not 5xx. */
export class BoasInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BoasInputError';
  }
}

export const LOCKED_MESSAGE = 'This PDF is locked. Run it through Unlock PDF first, then try again.';

/**
 * Opens a document. Encrypted input is refused instead of being read with its contents still
 * scrambled, which used to produce a corrupt but successful-looking result.
 */
export async function load(file: BoasPdfFile): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(file.buffer, { updateMetadata: false });
  } catch (error) {
    if (error instanceof EncryptedPDFError) throw new BoasInputError(`${file.name}: ${LOCKED_MESSAGE}`);
    throw new BoasInputError(`${file.name} could not be read as a PDF. It may be damaged: try Repair PDF.`);
  }
}

export async function save(pdf: PDFDocument): Promise<Buffer> {
  pdf.setProducer('Boas-PDF');
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

/** Copies the given zero-based pages, in order, into a new document. Repeats share resources. */
export async function pick(source: PDFDocument, indices: number[]): Promise<PDFDocument> {
  const output = await PDFDocument.create({ updateMetadata: false });
  for (const page of await output.copyPages(source, indices)) output.addPage(page);
  return output;
}

export function baseName(name: string): string {
  return name.replace(/\.[^./\\]+$/, '') || 'document';
}

export async function zipFiles(files: Array<{ name: string; data: Buffer | Uint8Array }>): Promise<Buffer> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const file of files) {
    let name = file.name;
    for (let copy = 2; used.has(name.toLowerCase()); copy++) name = file.name.replace(/(\.[^.]+)?$/, (ext) => ` (${copy})${ext}`);
    used.add(name.toLowerCase());
    zip.file(name, file.data);
  }
  return zip.generateAsync({ type: 'nodebuffer' });
}

/**
 * Deletes every object that can no longer be reached from the trailer.
 *
 * pdf-lib writes out all objects it parsed, including ones nothing points to any more. Without
 * this step "removed" metadata, notes and page contents stay readable inside the saved file.
 */
export function dropUnreachable(pdf: PDFDocument): void {
  const { context } = pdf;
  const seen = new Set<string>();
  const { Root, Info } = context.trailerInfo;
  const queue: Array<PDFObject | undefined> = [Root, Info];
  while (queue.length) {
    const object = queue.pop();
    if (object instanceof PDFRef) {
      if (seen.has(object.toString())) continue;
      seen.add(object.toString());
      queue.push(context.lookup(object));
    } else if (object instanceof PDFStream) {
      queue.push(object.dict);
    } else if (object instanceof PDFDict) {
      queue.push(...object.values());
    } else if (object instanceof PDFArray) {
      queue.push(...object.asArray());
    }
  }
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!seen.has(ref.toString())) context.delete(ref);
  }
}

export interface PageFrame {
  /** Size as the reader sees it, after rotation and cropping. */
  width: number;
  height: number;
  /** Rotation that makes drawn content look upright. */
  angle: number;
  /** Converts a point measured from the visible bottom-left corner into page coordinates. */
  point: (x: number, y: number) => { x: number; y: number };
}

/** Lets stamps be placed by what the reader sees, on rotated and cropped pages too. */
export function pageFrame(page: PDFPage): PageFrame {
  const box = page.getCropBox();
  const angle = ((page.getRotation().angle % 360) + 360) % 360;
  const sideways = angle === 90 || angle === 270;
  return {
    width: sideways ? box.height : box.width,
    height: sideways ? box.width : box.height,
    angle,
    point: (x, y) => {
      if (angle === 90) return { x: box.x + box.width - y, y: box.y + x };
      if (angle === 180) return { x: box.x + box.width - x, y: box.y + box.height - y };
      if (angle === 270) return { x: box.x + y, y: box.y + box.height - x };
      return { x: box.x + x, y: box.y + y };
    },
  };
}

/** The transform that turns a page's contents upright with its visible corner at the origin. */
export function uprightMatrix(page: PDFPage): [number, number, number, number, number, number] {
  const { x, y, width, height } = page.getCropBox();
  switch (((page.getRotation().angle % 360) + 360) % 360) {
    case 90: return [0, -1, 1, 0, -y, x + width];
    case 180: return [-1, 0, 0, -1, x + width, y + height];
    case 270: return [0, 1, -1, 0, y + height, -x];
    default: return [1, 0, 0, 1, -x, -y];
  }
}

export function name(value: string): PDFName {
  return PDFName.of(value);
}

/** Every dictionary in the file, including the ones attached to streams. */
export function* allDicts(pdf: PDFDocument): Generator<PDFDict> {
  const stack: PDFObject[] = pdf.context.enumerateIndirectObjects().map(([, object]) => object);
  while (stack.length) {
    const object = stack.pop()!;
    if (object instanceof PDFStream) stack.push(object.dict);
    else if (object instanceof PDFArray) stack.push(...object.asArray());
    else if (object instanceof PDFDict) {
      yield object;
      stack.push(...object.values());
    }
  }
}
