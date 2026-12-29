import { tableOfContents } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'table-of-contents', outputName: (name) => replaceExtension(name, 'contents.md'), convert: tableOfContents });
