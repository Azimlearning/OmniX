import { pdfToRtf } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'convert-to-rtf', outputName: (name) => replaceExtension(name, 'rtf'), convert: pdfToRtf });
