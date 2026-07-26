import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { unavailable } from '@/lib/boas-pdf';

const CERT_TYPES = ['PEM', 'PKCS12', 'PFX', 'JKS', 'SERVER'] as const;

// Digital certificate signing is a Boas module under active implementation.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const certType = formData.get('certType') as string | null;
  if (!file || !certType || !CERT_TYPES.includes(certType as (typeof CERT_TYPES)[number])) {
    return NextResponse.json(
      { error: `Provide a PDF file and certType (one of ${CERT_TYPES.join(', ')})` },
      { status: 400 }
    );
  }

  const privateKeyFile = formData.get('privateKeyFile') as File | null;
  const certFile = formData.get('certFile') as File | null;
  const p12File = formData.get('p12File') as File | null;
  const jksFile = formData.get('jksFile') as File | null;

  if (certType === 'PEM' && (!privateKeyFile || !certFile)) {
    return NextResponse.json({ error: 'certType PEM requires privateKeyFile and certFile' }, { status: 400 });
  }
  if ((certType === 'PKCS12' || certType === 'PFX') && !p12File) {
    return NextResponse.json({ error: `certType ${certType} requires p12File` }, { status: 400 });
  }
  if (certType === 'JKS' && !jksFile) {
    return NextResponse.json({ error: 'certType JKS requires jksFile' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'sign' });
  try {
    updateJobStatus(db, job.id, 'running');
    await unavailable('certificate signing');
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
