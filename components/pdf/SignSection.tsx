'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ToolResult, useToolRun } from './toolRun';

const FILES = {
  PKCS12: [{ name: 'p12File', label: 'certificate', accept: '.p12,.pfx' }],
  PEM: [
    { name: 'privateKeyFile', label: 'private key', accept: '.pem,.key' },
    { name: 'certFile', label: 'certificate', accept: '.pem,.crt,.cer' },
  ],
} as const;
type CertType = keyof typeof FILES;

export function SignSection() {
  const [file, setFile] = useState<File | null>(null);
  const [certType, setCertType] = useState<CertType>('PKCS12');
  const [certificates, setCertificates] = useState<Record<string, File>>({});
  const [password, setPassword] = useState('');
  const { busy, run, reset, fail, ...result } = useToolRun();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return fail('Select a PDF first.');
    const missing = FILES[certType].find((entry) => !certificates[entry.name]);
    if (missing) return fail(`Select your ${missing.label} file.`);
    const form = new FormData();
    form.append('file', file);
    form.append('certType', certType);
    form.append('password', password);
    FILES[certType].forEach((entry) => form.append(entry.name, certificates[entry.name]));
    await run('/api/pdf/sign', form, 'Signed.');
  }

  return (
    <form className="tool-panel space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">Sign with a certificate</h2>
      <p className="tool-note">Adds a digital signature that shows who signed and whether the file changed afterwards. It is not a picture of a signature: use Add Image for that. Your certificate and password are used once and never stored.</p>
      <Dropzone label="Select PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([chosen]) => { setFile(chosen); reset(); }}>
        {file && <p className="tool-note">Selected: {file.name}</p>}
      </Dropzone>
      <label className="block text-sm font-medium">
        Certificate type
        <select className="mt-1 block w-full border p-2" value={certType} onChange={(event) => { setCertType(event.target.value as CertType); reset(); }}>
          <option value="PKCS12">One file (.p12 or .pfx)</option>
          <option value="PEM">Separate key and certificate (.pem)</option>
        </select>
      </label>
      {FILES[certType].map((entry) => (
        <Dropzone key={entry.name} label={`Select ${entry.label}`} hint={entry.accept.replaceAll(',', ' or ')} accept={entry.accept} disabled={busy} onFilesSelected={([chosen]) => { setCertificates((current) => ({ ...current, [entry.name]: chosen })); reset(); }}>
          {certificates[entry.name] && <p className="tool-note">Selected: {certificates[entry.name].name}</p>}
        </Dropzone>
      ))}
      <label className="block text-sm font-medium">
        Certificate password (if it has one)
        <input type="password" autoComplete="off" className="mt-1 block w-full border p-2" value={password} onChange={(event) => { setPassword(event.target.value); reset(); }} />
      </label>
      <button type="submit" disabled={busy}>{busy ? 'Brewing…' : 'Brew'}</button>
      <ToolResult {...result} />
    </form>
  );
}
