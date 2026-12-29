import { signatureReport } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'verify-signature', outputName: (name) => replaceExtension(name, 'signatures.txt'), convert: signatureReport });
