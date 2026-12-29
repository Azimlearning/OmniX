import { showJavaScript } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'show-javascript', outputName: (name) => replaceExtension(name, 'javascript.txt'), convert: showJavaScript });
