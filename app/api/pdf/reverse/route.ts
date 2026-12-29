import { reversePages } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'reverse', convert: reversePages });
