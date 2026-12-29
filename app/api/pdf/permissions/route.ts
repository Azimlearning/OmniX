import { permissionReport } from '@/lib/boas-pdf';
import { pdfRoute, replaceExtension } from '@/lib/pdf/route-helpers';

export const POST = pdfRoute({ type: 'permissions', outputName: (name) => replaceExtension(name, 'permissions.txt'), convert: permissionReport });
