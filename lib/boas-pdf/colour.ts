import {
  PDFArray, PDFDocument, fill, popGraphicsState, pushGraphicsState, rectangle, setFillingGrayscaleColor, setGraphicsState, type PDFPage,
} from '@cantoo/pdf-lib';
import { BoasInputError, load, name, save, type BoasPdfFile } from './core';
import { renderPage, withDocument } from './render';

/**
 * Paints white paper beneath the page. Bare paper is transparent as far as blend modes are
 * concerned, so without this the adjustment layer itself shows through as a grey page.
 */
function addPaper(pdf: PDFDocument, page: PDFPage) {
  const { x, y, width, height } = page.getMediaBox();
  const paper = pdf.context.register(pdf.context.flateStream(`q 1 1 1 rg ${x} ${y} ${width} ${height} re f Q\n`));
  const contents = page.node.get(name('Contents'));
  const resolved = pdf.context.lookup(contents);
  const existing = resolved instanceof PDFArray ? resolved.asArray() : contents ? [contents] : [];
  page.node.set(name('Contents'), pdf.context.obj([paper, ...existing]));
}

type Layer = { shade: number; opacity?: number; blend: 'Screen' | 'Multiply' | 'ColorDodge' | 'ColorBurn' | 'Saturation' };

async function paint(file: BoasPdfFile, layers: Layer[]): Promise<Buffer> {
  const pdf = await load(file);
  const states = layers.map(({ blend, opacity = 1 }) => pdf.context.register(pdf.context.obj({ Type: 'ExtGState', BM: blend, ca: opacity, CA: opacity })));
  for (const page of layers.length ? pdf.getPages() : []) {
    addPaper(pdf, page);
    const { x, y, width, height } = page.getMediaBox();
    for (const [index, { shade }] of layers.entries()) {
      page.pushOperators(
        pushGraphicsState(),
        setGraphicsState(page.node.newExtGState('Tone', states[index])),
        setFillingGrayscaleColor(shade),
        rectangle(x, y, width, height),
        fill(),
        popGraphicsState(),
      );
    }
  }
  return save(pdf);
}

export async function adjustColours(file: BoasPdfFile, options: { brightness?: number; contrast?: number } = {}): Promise<Buffer> {
  const { brightness = 0, contrast = 0 } = options;
  if (![brightness, contrast].every(Number.isFinite) || brightness < -100 || brightness > 100 || contrast < 0 || contrast > 100) {
    throw new BoasInputError('Brightness must be -100 to 100 and contrast must be 0 to 100');
  }
  const layers: Layer[] = [];
  if (brightness > 0) layers.push({ shade: 1, opacity: brightness / 150, blend: 'Screen' });
  if (brightness < 0) layers.push({ shade: 0, opacity: -brightness / 150, blend: 'Multiply' });
  if (contrast > 0) {
    // Stretch the middle tones: the dodge layer lifts the light end, the burn layer drops the dark end.
    const cut = (1 - 1 / (1 + contrast / 100)) / 2;
    layers.push({ shade: cut, blend: 'ColorDodge' });
    layers.push({ shade: 1 - cut / (1 - cut), blend: 'ColorBurn' });
  }
  return paint(file, layers);
}

export async function desaturatePdf(file: BoasPdfFile, strength = 60): Promise<Buffer> {
  if (!Number.isFinite(strength) || strength < 0 || strength > 100) throw new BoasInputError('Desaturation strength must be between 0 and 100');
  return paint(file, strength ? [{ shade: 0.5, opacity: strength / 100, blend: 'Saturation' }] : []);
}

/** Redraws each page as a slightly crooked, grainy photocopy. */
export async function scannerEffect(file: BoasPdfFile, intensity = 30): Promise<Buffer> {
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 100) throw new BoasInputError('Scanner effect intensity must be between 0 and 100');
  const { createCanvas } = await import('@napi-rs/canvas');
  const strength = intensity / 100;
  return withDocument(file, async (document) => {
    const output = await PDFDocument.create({ updateMetadata: false });
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const { canvas } = await renderPage(page, 150);
      const { width, height } = canvas;
      const sheet = createCanvas(width, height);
      const context = sheet.getContext('2d');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.translate(width / 2, height / 2);
      context.rotate((random() - 0.5) * 0.035 * strength);
      context.drawImage(canvas, -width / 2, -height / 2);
      context.setTransform(1, 0, 0, 1, 0, 0);
      const pixels = context.getImageData(0, 0, width, height);
      const { data } = pixels;
      for (let at = 0; at < data.length; at += 4) {
        const grey = data[at] * 0.299 + data[at + 1] * 0.587 + data[at + 2] * 0.114;
        const grain = (random() - 0.5) * 60 * strength - 10 * strength;
        for (let channel = 0; channel < 3; channel++) data[at + channel] += (grey - data[at + channel]) * strength + grain;
      }
      context.putImageData(pixels, 0, 0);
      const image = await output.embedJpg(await sheet.encode('jpeg', 72));
      const size = page.getViewport({ scale: 1 });
      output.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
      page.cleanup();
    }
    return save(output);
  });
}
