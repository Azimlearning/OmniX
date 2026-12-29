import { autoSplit, baseName } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'auto-split', outputName: (name) => `${baseName(name)}-split.zip`, convert: autoSplit });
