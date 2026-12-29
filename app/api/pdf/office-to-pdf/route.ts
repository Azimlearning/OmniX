import { officeToPdf } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'office-to-pdf', accepts: /\.(docx?|xlsx?|pptx?|rtf|txt)$/i, outputName: (name) => replaceExtension(name, 'pdf'), convert: officeToPdf });
