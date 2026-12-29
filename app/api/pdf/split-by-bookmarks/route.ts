import { baseName, splitByBookmarks } from '@/lib/boas-pdf';
import { pdfRoute } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'split-by-bookmarks', outputName: (name) => `${baseName(name)}-chapters.zip`, convert: splitByBookmarks });
