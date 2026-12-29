import { markdownToPdf } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'convert-from-markdown', accepts: /\.(md|markdown|zip)$/i, outputName: (name) => replaceExtension(name, 'pdf'), convert: markdownToPdf });
