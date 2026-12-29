import { pdfToMarkdown } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'convert-to-markdown', outputName: (name) => replaceExtension(name, 'md'), convert: pdfToMarkdown });
