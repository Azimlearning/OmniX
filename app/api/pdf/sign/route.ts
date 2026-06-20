import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient, type CertSignOptions, type StirlingFile } from '@/lib/stirling/client';
import { env } from '@/config/env';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');
const CERT_TYPES = ['PEM', 'PKCS12', 'PFX', 'JKS', 'SERVER'] as const;

async function toStirlingFile(file: File): Promise<StirlingFile> {
  return { name: file.name, buffer: Buffer.from(await file.arrayBuffer()), mimeType: file.type };
}

// Digital certificate signing (Stirling's cert-sign) — there's no separate "visual stamp" signer.
// certType picks which credential file(s) are required: PEM needs privateKeyFile+certFile, PKCS12/PFX
// need p12File, JKS needs jksFile, SERVER uses a server-side keystore (depends on an optional Stirling
// feature that may not be configured in this deployment — a clean 502 if so, not a crash).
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

  const password = (formData.get('password') as string | null) ?? undefined;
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
    const opts: CertSignOptions = {
      certType: certType as CertSignOptions['certType'],
      password,
      privateKeyFile: privateKeyFile ? await toStirlingFile(privateKeyFile) : undefined,
      certFile: certFile ? await toStirlingFile(certFile) : undefined,
      p12File: p12File ? await toStirlingFile(p12File) : undefined,
      jksFile: jksFile ? await toStirlingFile(jksFile) : undefined,
    };
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const signed = await stirling.certSign(await toStirlingFile(file), opts);

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `signed-${job.id}.pdf`);
    await writeFile(outPath, signed);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
