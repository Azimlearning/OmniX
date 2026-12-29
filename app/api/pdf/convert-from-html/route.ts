import { htmlToPdf } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'convert-from-html', accepts: /\.(html?|zip)$/i, outputName: (name) => replaceExtension(name, 'pdf'), convert: htmlToPdf });
