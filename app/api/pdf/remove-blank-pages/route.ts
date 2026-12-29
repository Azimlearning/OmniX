import { removeBlankPages } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'remove-blank-pages', convert: removeBlankPages });
