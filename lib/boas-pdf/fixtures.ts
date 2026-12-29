import { PDFDocument, PDFName, PDFString, StandardFonts, degrees } from '@cantoo/pdf-lib';
import type { BoasPdfFile } from './index';

/** One page of text per entry. An empty string makes a blank page. */
export async function pdfWith(pages: string[], name = 'report.pdf'): Promise<BoasPdfFile> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const text of pages) {
    const page = pdf.addPage([400, 600]);
    text.split('\n').forEach((line, index) => line && page.drawText(line, { x: 40, y: 540 - index * 24, size: 14, font }));
  }
  return { name, buffer: Buffer.from(await pdf.save()) };
}

/** A PDF carrying everything people forget is in there: author, a note, a script and a turned page. */
export async function pdfWithSecrets(): Promise<BoasPdfFile> {
  const pdf = await PDFDocument.load((await pdfWith(['Public words', 'Turned page'])).buffer);
  pdf.setAuthor('SecretAuthor');
  pdf.addJavaScript('greet', 'app.alert("SecretScript")');
  const page = pdf.getPage(0);
  const note = pdf.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [10, 10, 30, 30], Contents: PDFString.of('SecretNote') });
  page.node.set(PDFName.of('Annots'), pdf.context.obj([pdf.context.register(note)]));
  pdf.getPage(1).setRotation(degrees(90));
  return { name: 'secrets.pdf', buffer: Buffer.from(await pdf.save({ useObjectStreams: false })) };
}
