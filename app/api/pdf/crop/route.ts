import { cropMargins } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'crop', convert: (file) => cropMargins(file) });
