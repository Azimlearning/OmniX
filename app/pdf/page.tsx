'use client';
import { useState } from 'react';

export default function PdfManagerPage() {
  return (
    <main className="p-8 space-y-10 max-w-2xl">
      <h1 className="text-2xl font-semibold">PDF Manager</h1>

      <FileOpSection title="Merge PDFs" endpoint="/api/pdf/merge" fileFieldName="files" multiple minFiles={2} />
      <FileOpSection
        title="Split"
        endpoint="/api/pdf/split"
        fields={[{ name: 'pageNumbers', label: 'Split after pages (e.g. 1,3,5-10)', placeholder: '1,3,5-10' }]}
        outputHint="Output is a .zip of the split files."
      />
      <FileOpSection
        title="Reorder Pages"
        endpoint="/api/pdf/reorder"
        fields={[{ name: 'pageNumbers', label: 'New page order (e.g. 3,1,2)', placeholder: '3,1,2' }]}
      />
      <FileOpSection
        title="Rotate"
        endpoint="/api/pdf/rotate"
        fields={[{ name: 'angle', label: 'Angle', type: 'number', defaultValue: '90' }]}
      />
      <FileOpSection
        title="Compress"
        endpoint="/api/pdf/compress"
        fields={[{ name: 'optimizeLevel', label: 'Optimize level (1-9)', type: 'number', defaultValue: '5' }]}
      />
      <FileOpSection
        title="Watermark"
        endpoint="/api/pdf/watermark"
        fields={[{ name: 'watermarkText', label: 'Watermark text', placeholder: 'DRAFT' }]}
      />
      <FileOpSection
        title="Redact"
        endpoint="/api/pdf/redact"
        fields={[{ name: 'listOfText', label: 'Terms to redact (comma-separated)', placeholder: 'confidential,secret' }]}
      />
      <FileOpSection title="OCR (add searchable text layer)" endpoint="/api/pdf/ocr" />
      <FileOpSection title="Convert to Word" endpoint="/api/pdf/convert-to-word" outputHint="Output is a .docx file." />
      <FileOpSection title="Convert to Image" endpoint="/api/pdf/convert-to-image" outputHint="Output is a .png file." />
      <FileOpSection
        title="Convert from HTML"
        endpoint="/api/pdf/convert-from-html"
        accept=".html,.zip"
        outputHint="Upload an .html file, or a .zip bundling HTML + CSS/images."
      />
      <FileOpSection
        title="Convert from Markdown"
        endpoint="/api/pdf/convert-from-markdown"
        accept=".md,.zip"
        outputHint="Upload a .md file, or a .zip bundling Markdown + images."
      />

      <SignSection />
      <AnalyzeSection />
    </main>
  );
}

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number';
  placeholder?: string;
  defaultValue?: string;
}

function FileOpSection({
  title,
  endpoint,
  fileFieldName = 'file',
  accept = 'application/pdf',
  multiple = false,
  minFiles = 1,
  fields = [],
  outputHint,
}: {
  title: string;
  endpoint: string;
  fileFieldName?: string;
  accept?: string;
  multiple?: boolean;
  minFiles?: number;
  fields?: FieldConfig[];
  outputHint?: string;
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [files, setFiles] = useState<FileList | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']))
  );
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (!files || files.length < minFiles) {
      setStatus(`Select at least ${minFiles} PDF file${minFiles > 1 ? 's' : ''}.`);
      return;
    }
    for (const f of fields) {
      if (!fieldValues[f.name]?.trim()) {
        setStatus(`Fill in: ${f.label}`);
        return;
      }
    }
    setIsLoading(true);
    setStatus('Processing…');
    setOutputPath('');
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append(fileFieldName, f));
      for (const f of fields) formData.append(f.name, fieldValues[f.name]);
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Done.');
      setOutputPath(data.job.output_path);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="text-xs text-gray-500">{outputHint}</p>}
      <input type="file" accept={accept} multiple={multiple} onChange={(e) => setFiles(e.target.files)} />
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`${slug}-${f.name}`} className="block text-sm font-medium">
            {f.label}
          </label>
          <input
            id={`${slug}-${f.name}`}
            type={f.type ?? 'text'}
            className="w-full border p-2"
            placeholder={f.placeholder}
            value={fieldValues[f.name] ?? ''}
            onChange={(e) => setFieldValues((v) => ({ ...v, [f.name]: e.target.value }))}
          />
        </div>
      ))}
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? 'Processing…' : title}
      </button>
      <p>{status}</p>
      {outputPath && <p className="text-sm text-gray-500">Saved to: {outputPath}</p>}
    </section>
  );
}

const CERT_TYPES = ['PKCS12', 'PFX', 'JKS', 'PEM', 'SERVER'] as const;

function SignSection() {
  const [file, setFile] = useState<File | null>(null);
  const [certType, setCertType] = useState<(typeof CERT_TYPES)[number]>('PKCS12');
  const [password, setPassword] = useState('');
  const [p12File, setP12File] = useState<File | null>(null);
  const [jksFile, setJksFile] = useState<File | null>(null);
  const [privateKeyFile, setPrivateKeyFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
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
    setStatus('Signing…');
    setOutputPath('');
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
      setStatus('Done.');
      setOutputPath(data.job.output_path);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Sign (digital certificate)</h2>
      <p className="text-xs text-gray-500">
        Applies a real digital signature, not a visual stamp. Bring your own certificate.
      </p>
      <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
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
          <label htmlFor="sign-p12" className="block text-sm font-medium">
            {certType} file (.p12/.pfx)
          </label>
          <input id="sign-p12" type="file" onChange={(e) => setP12File(e.target.files?.[0] ?? null)} />
        </div>
      )}
      {certType === 'JKS' && (
        <div>
          <label htmlFor="sign-jks" className="block text-sm font-medium">
            Keystore file (.jks)
          </label>
          <input id="sign-jks" type="file" onChange={(e) => setJksFile(e.target.files?.[0] ?? null)} />
        </div>
      )}
      {certType === 'PEM' && (
        <>
          <div>
            <label htmlFor="sign-key" className="block text-sm font-medium">
              Private key file
            </label>
            <input id="sign-key" type="file" onChange={(e) => setPrivateKeyFile(e.target.files?.[0] ?? null)} />
          </div>
          <div>
            <label htmlFor="sign-cert" className="block text-sm font-medium">
              Certificate file
            </label>
            <input id="sign-cert" type="file" onChange={(e) => setCertFile(e.target.files?.[0] ?? null)} />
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
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? 'Signing…' : 'Sign'}
      </button>
      <p>{status}</p>
      {outputPath && <p className="text-sm text-gray-500">Saved to: {outputPath}</p>}
    </section>
  );
}

const ANALYZE_PRESETS = [
  { label: 'Summarize', instruction: 'Summarize this document in 3 bullet points.' },
  { label: 'Q&A', instruction: '' },
  {
    label: 'Extract as JSON',
    instruction: 'Extract the key fields and tables from this document. Return ONLY valid JSON, no other text.',
  },
  { label: 'Rewrite / condense', instruction: 'Rewrite and condense this document, preserving the key information.' },
] as const;

function AnalyzeSection() {
  const [text, setText] = useState('');
  const [preset, setPreset] = useState<string>(ANALYZE_PRESETS[0].label);
  const [instruction, setInstruction] = useState<string>(ANALYZE_PRESETS[0].instruction);
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handlePresetChange(label: string) {
    setPreset(label);
    const found = ANALYZE_PRESETS.find((p) => p.label === label);
    setInstruction(found?.instruction ?? '');
  }

  async function handleAnalyze() {
    if (!text.trim() || !instruction.trim()) {
      setStatus('Paste some text and provide an instruction.');
      return;
    }
    setIsLoading(true);
    setStatus('Asking Claude…');
    setResult('');
    try {
      const res = await fetch('/api/pdf/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, instruction }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus(`Done (provider: ${data.job.provider}, est. cost: $${data.job.cost_estimate?.toFixed(4)})`);
      setResult(data.result);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Ask Claude about a document (paste text)</h2>
      <div className="flex gap-2">
        {ANALYZE_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => handlePresetChange(p.label)}
            className={`px-3 py-1 rounded border text-sm ${
              preset === p.label ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <textarea
        className="w-full border p-2"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste document text here…"
      />
      <label htmlFor="instruction" className="block text-sm font-medium">
        Instruction
      </label>
      <input
        id="instruction"
        className="w-full border p-2"
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        placeholder="e.g. What is the total invoice amount?"
      />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleAnalyze}
        disabled={isLoading}
      >
        {isLoading ? 'Analyzing…' : 'Analyze'}
      </button>
      <p>{status}</p>
      {result && <pre className="whitespace-pre-wrap border p-3 bg-gray-50">{result}</pre>}
    </section>
  );
}
