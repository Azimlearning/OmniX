export { BoasInputError, baseName, zipFiles, type BoasPdfFile } from './core';
export { blocksToPdf, htmlToPdf, markdownToPdf, officeToPdf, textToPdf } from './author';
export { mergePdfs, readBookmarks, splitByBookmarks } from './bookmarks';
export { archive, compress, cropMargins, removeAnnotations, removeImages, repair, sanitizePdf } from './clean';
export { adjustColours, desaturatePdf, scannerEffect } from './colour';
export { pdfToCsv, pdfToDocx, pdfToMarkdown, pdfToPptx, pdfToRtf, pdfToXlsx } from './export';
export { fillForm, flattenPdf, listFormFields, type FormField } from './forms';
export { extractImages } from './images';
export { metadata, removeMetadata, setMetadata, suggestPdfFileName, tableOfContents, type BoasMetadata } from './metadata';
export { ocrPdf } from './ocr';
export {
  addBlankPages, autoRotate, autoSplit, duplicatePages, extractPages, multiPageLayout, overlayPdf, parsePageRange, removeBlankPages,
  removePages, reorder, reversePages, rotate, scalePages, split, splitBySize, splitRanges,
} from './pages';
export { redactText } from './redact';
export { pdfToImages, type ImageFormat } from './render';
export { permissionReport, protect, showJavaScript, signatureReport, unlock } from './security';
export { signPdf, type SigningCertificate } from './sign';
export { addFileName, addImage, addPageNumbers, addText, imagesToPdf, watermark } from './stamp';
export { extractText } from './text';
