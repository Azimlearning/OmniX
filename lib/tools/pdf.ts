import type { GalleryTool } from './types';

// productName is the Matcha Bar's flavor name for each function — see
// Design/omnix-cafe/03-components.md's MenuTable. title/description stay literal.
export const PDF_TOOLS: GalleryTool[] = [
  { id: 'merge', icon: '⊕', title: 'Merge PDF', productName: 'House Blend', description: 'Combine PDFs in the order you choose, with an optional output name.', leaves: true, category: 'Organize' },
  { id: 'split', icon: '⊘', title: 'Split PDF', productName: 'Single-Origin Pour', description: 'Split a document after selected pages into a ZIP archive.', category: 'Organize' },
  { id: 'reorder', icon: '↕', title: 'Reorder Pages', productName: 'Re-Steep', description: 'Drag pages into a new order.', category: 'Organize' },
  { id: 'rotate', icon: '↻', title: 'Rotate PDF', productName: 'Whisked Realign', description: 'Rotate all pages by the selected angle.', category: 'Organize' },
  { id: 'crop', icon: '⛶', title: 'Crop PDF', productName: 'Trimmed Leaf', description: 'Auto-trim whitespace margins on every page.', category: 'Organize' },
  { id: 'compress', icon: '◈', title: 'Compress PDF', productName: 'Concentrate Shot', description: 'Reduce PDF size with an optimisation level.', category: 'Optimize' },
  { id: 'repair', icon: '⚒', title: 'Repair PDF', productName: 'Reclaimed Batch', description: 'Fix a damaged or corrupted PDF.', category: 'Optimize' },
  { id: 'pdfa', icon: 'A', title: 'PDF to PDF/A', productName: 'Archive Grade', description: 'Convert to the long-term archival PDF/A format.', category: 'Optimize' },
  { id: 'html', icon: '⌘', title: 'HTML to PDF', productName: 'Raw Intake · HTML', description: 'Turn an HTML file or ZIP package into a PDF.', category: 'Convert to PDF' },
  { id: 'markdown', icon: 'M', title: 'Markdown to PDF', productName: 'Raw Intake · Markdown', description: 'Render a Markdown file or ZIP package as a PDF.', category: 'Convert to PDF' },
  { id: 'image-to-pdf', icon: '▨', title: 'JPG to PDF', productName: 'Raw Intake · Image', description: 'Combine one or more images into a PDF — drag to set page order.', category: 'Convert to PDF' },
  { id: 'office-to-pdf', icon: '⇄', title: 'Office to PDF', productName: 'Raw Intake · Office', description: 'Convert Word, Excel, or PowerPoint files to PDF.', category: 'Convert to PDF' },
  { id: 'word', icon: 'W', title: 'PDF to Word', productName: 'Cross-Brew · Word', description: 'Convert a PDF to a Word document.', category: 'Convert from PDF' },
  { id: 'image', icon: '▧', title: 'PDF to Image', productName: 'Cross-Brew · Image', description: 'Convert a PDF into a PNG image.', category: 'Convert from PDF' },
  { id: 'powerpoint', icon: 'P', title: 'PDF to PowerPoint', productName: 'Cross-Brew · Slides', description: 'Convert a PDF to a .pptx presentation.', category: 'Convert from PDF' },
  { id: 'excel', icon: 'X', title: 'PDF to Excel', productName: 'Cross-Brew · Sheet', description: 'Extract tabular data from a PDF into .xlsx.', category: 'Convert from PDF' },
  { id: 'pdf-markdown', icon: 'M', title: 'PDF to Markdown', productName: 'Cross-Brew · Markdown', description: 'Convert a PDF to a Markdown file.', category: 'Convert from PDF' },
  { id: 'watermark', icon: '✎', title: 'Watermark', productName: 'Stamped Ceremonial', description: 'Add a text watermark across a PDF.', category: 'Edit' },
  { id: 'redact', icon: '■', title: 'Redact PDF', productName: 'Blacked-Out Batch', description: 'Find and redact a comma-separated list of terms.', category: 'Edit' },
  { id: 'page-numbers', icon: '#', title: 'Page Numbers', productName: 'Batch Numbering', description: 'Stamp page numbers onto a PDF.', category: 'Edit' },
  { id: 'ocr', icon: '◫', title: 'OCR Scan', productName: 'Steeped Extract', description: 'Add a searchable text layer to a scanned PDF.', category: 'Edit' },
  { id: 'protect', icon: '🔒', title: 'Protect PDF', productName: 'Vault Reserve', description: 'Add password protection to a PDF.', category: 'Security' },
  { id: 'unlock', icon: '🔓', title: 'Unlock PDF', productName: 'Reserve Released', description: 'Remove password protection from a PDF.', category: 'Security' },
  { id: 'sign', icon: '✦', title: 'Sign PDF', productName: 'Sealed Batch', description: 'Apply a certificate-based digital signature.', category: 'Security' },
  { id: 'form-fill', icon: '▤', title: 'Fill PDF Form', productName: 'Order Ticket', description: 'Inspect and fill a PDF form’s fields.', category: 'Forms & Analysis' },
  { id: 'analyze', icon: '?', title: 'Ask Claude', productName: 'The Consult', description: 'Summarize, query, extract, rewrite, or translate pasted document text.', leaves: true, cost: '~2¢', category: 'Forms & Analysis' },
  { id: 'compare', icon: '⇔', title: 'Compare PDF', productName: 'Side-by-Side Tasting', description: 'View two PDFs side by side and highlight differences.', category: 'Forms & Analysis' },
];
