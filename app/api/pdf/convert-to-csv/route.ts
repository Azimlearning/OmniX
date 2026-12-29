import { pdfToCsv } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'convert-to-csv', outputName: (name) => replaceExtension(name, 'csv'), convert: pdfToCsv });
