import { flattenPdf } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'flatten', convert: flattenPdf });
