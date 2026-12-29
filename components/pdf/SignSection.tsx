'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

const CERT_TYPES = ['PKCS12', 'PFX', 'JKS', 'PEM', 'SERVER'] as const;

export function SignSection() {
  const [file, setFile] = useState<File | null>(null);
  const [certType, setCertType] = useState<(typeof CERT_TYPES)[number]>('PKCS12');
  const [password, setPassword] = useState('');
  const [p12File, setP12File] = useState<File | null>(null);
  const [jksFile, setJksFile] = useState<File | null>(null);
  const [privateKeyFile, setPrivateKeyFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (!file) {
      setStatus('Select a PDF file.');
      return;
    }
    if (certType === 'PEM' && (!privateKeyFile || !certFile)) {
      setStatus('PEM requires a private key file and a cert file.');
      return;
    }
    if ((certType === 'PKCS12' || certType === 'PFX') && !p12File) {
      setStatus(`${certType} requires a .p12/.pfx file.`);
      return;
    }
    if (certType === 'JKS' && !jksFile) {
      setStatus('JKS requires a .jks file.');
      return;
    }
    setIsLoading(true);
    setStatus('Brewing…');
    setOutputPath('');
    setJobId('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('certType', certType);
      if (password) formData.append('password', password);
      if (p12File) formData.append('p12File', p12File);
      if (jksFile) formData.append('jksFile', jksFile);
      if (privateKeyFile) formData.append('privateKeyFile', privateKeyFile);
      if (certFile) formData.append('certFile', certFile);
      const res = await fetch('/api/pdf/sign', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Batch ready.');
      setOutputPath(data.job.output_path);
      setJobId(data.job.id);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Sign (digital certificate)</h2>
      <p className="text-xs text-gray-500">
        Applies a real digital signature, not a visual stamp. Bring your own certificate.
      </p>
      <Dropzone accept="application/pdf" onFilesSelected={(files) => setFile(files[0] ?? null)}>
        {file && <p className="text-xs text-gray-500">Selected: {file.name}</p>}
      </Dropzone>
      <label htmlFor="sign-cert-type" className="block text-sm font-medium">
        Certificate type
      </label>
      <select
        id="sign-cert-type"
        className="w-full border p-2"
        value={certType}
        onChange={(e) => setCertType(e.target.value as (typeof CERT_TYPES)[number])}
      >
        {CERT_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      {(certType === 'PKCS12' || certType === 'PFX') && (
        <div>
          <label className="block text-sm font-medium">{certType} file (.p12/.pfx)</label>
          <Dropzone onFilesSelected={(files) => setP12File(files[0] ?? null)}>
            {p12File && <p className="text-xs text-gray-500">Selected: {p12File.name}</p>}
          </Dropzone>
        </div>
      )}
      {certType === 'JKS' && (
        <div>
          <label className="block text-sm font-medium">Keystore file (.jks)</label>
          <Dropzone onFilesSelected={(files) => setJksFile(files[0] ?? null)}>
            {jksFile && <p className="text-xs text-gray-500">Selected: {jksFile.name}</p>}
          </Dropzone>
        </div>
      )}
      {certType === 'PEM' && (
        <>
          <div>
            <label className="block text-sm font-medium">Private key file</label>
            <Dropzone onFilesSelected={(files) => setPrivateKeyFile(files[0] ?? null)}>
              {privateKeyFile && <p className="text-xs text-gray-500">Selected: {privateKeyFile.name}</p>}
            </Dropzone>
          </div>
          <div>
            <label className="block text-sm font-medium">Certificate file</label>
            <Dropzone onFilesSelected={(files) => setCertFile(files[0] ?? null)}>
              {certFile && <p className="text-xs text-gray-500">Selected: {certFile.name}</p>}
            </Dropzone>
          </div>
        </>
      )}
      {certType !== 'SERVER' && (
        <div>
          <label htmlFor="sign-password" className="block text-sm font-medium">
            Password (if required)
          </label>
          <input
            id="sign-password"
            type="password"
            className="w-full border p-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      )}
      <button onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Brewing…' : 'Brew'}
      </button>
      <p>{status}</p>
      {jobId && (
        <a
          href={outputPath ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}` : `/api/workspace/download?jobId=${jobId}`}
          className="result-link"
        >
          Download result
        </a>
      )}
      {outputPath && <p className="text-xs text-gray-400">Saved: {outputPath}</p>}
    </section>
  );
}
