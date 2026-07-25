'use client';
import { Suspense, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { upload } from '@vercel/blob/client';
import { ToolGallery, type GalleryTool } from '@/components/tools/ToolGallery';

// pdfjs-dist touches `window`/canvas/worker loading at import time — client-only, same guard as
// P2's Konva canvas and P4's ARStage.
const ComparePdfSection = dynamic(() => import('@/components/pdf/ComparePdf'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading PDF viewer…</p>,
});

export default function PdfManagerPage() {
  return <Suspense fallback={<ToolPageLoading module="pdf" />}><PdfManagerContent /></Suspense>;
}

function PdfManagerContent() {
  const activeTool = useSearchParams().get('tool');
  if (!activeTool) {
    return <ToolGallery module="pdf" title="PDF Manager" description="Choose one tool to open a focused workspace. OmniX makes it clear before an operation leaves your device." tools={PDF_TOOLS} />;
  }

  const toolName = PDF_TOOLS.find((tool) => tool.id === activeTool)?.title ?? 'PDF Tool';
  return (
    <main className="module-page module-pdf focused-tool-page space-y-6">
      <Link className="back-link" href="/pdf">← All PDF tools</Link>
      <p className="module-kicker">PDF Manager · focused workspace</p>
      <h1>{toolName}</h1>

      {activeTool === 'merge' && <FileOpSection
        title="Merge PDFs"
        endpoint="/api/pdf/merge"
        fileFieldName="files"
        multiple
        minFiles={2}
        directDownload
        directBlobUpload
        outputHint="Files upload privately before merging; each PDF can be up to 50 MB."
      />}
      {activeTool === 'split' && <FileOpSection
        title="Split"
        endpoint="/api/pdf/split"
        fields={[{ name: 'pageNumbers', label: 'Split after pages (e.g. 1,3,5-10)', placeholder: '1,3,5-10' }]}
        outputHint="Output is a .zip of the split files."
      />}
      {activeTool === 'reorder' && <FileOpSection
        title="Reorder Pages"
        endpoint="/api/pdf/reorder"
        fields={[{ name: 'pageNumbers', label: 'New page order (e.g. 3,1,2)', placeholder: '3,1,2' }]}
      />}
      {activeTool === 'rotate' && <FileOpSection
        title="Rotate"
        endpoint="/api/pdf/rotate"
        fields={[{ name: 'angle', label: 'Angle', type: 'number', defaultValue: '90' }]}
      />}
      {activeTool === 'compress' && <FileOpSection
        title="Compress"
        endpoint="/api/pdf/compress"
        fields={[{ name: 'optimizeLevel', label: 'Optimize level (1-9)', type: 'number', defaultValue: '5' }]}
      />}
      {activeTool === 'watermark' && <FileOpSection
        title="Watermark"
        endpoint="/api/pdf/watermark"
        fields={[{ name: 'watermarkText', label: 'Watermark text', placeholder: 'DRAFT' }]}
      />}
      {activeTool === 'redact' && <FileOpSection
        title="Redact"
        endpoint="/api/pdf/redact"
        fields={[{ name: 'listOfText', label: 'Terms to redact (comma-separated)', placeholder: 'confidential,secret' }]}
      />}
      {activeTool === 'ocr' && <FileOpSection title="OCR (add searchable text layer)" endpoint="/api/pdf/ocr" />}
      {activeTool === 'word' && <FileOpSection title="Convert to Word" endpoint="/api/pdf/convert-to-word" outputHint="Output is a .docx file." />}
      {activeTool === 'image' && <FileOpSection title="Convert to Image" endpoint="/api/pdf/convert-to-image" outputHint="Output is a .png file." />}
      {activeTool === 'html' && <FileOpSection
        title="Convert from HTML"
        endpoint="/api/pdf/convert-from-html"
        accept=".html,.zip"
        outputHint="Upload an .html file, or a .zip bundling HTML + CSS/images."
      />}
      {activeTool === 'markdown' && <FileOpSection
        title="Convert from Markdown"
        endpoint="/api/pdf/convert-from-markdown"
        accept=".md,.zip"
        outputHint="Upload a .md file, or a .zip bundling Markdown + images."
      />}

      {activeTool === 'protect' && <FileOpSection
        title="Protect PDF"
        endpoint="/api/pdf/protect"
        fields={[{ name: 'password', label: 'Password', type: 'password', placeholder: 'Choose a password' }]}
      />}
      {activeTool === 'unlock' && <FileOpSection
        title="Unlock PDF"
        endpoint="/api/pdf/unlock"
        fields={[{ name: 'password', label: 'Current password', type: 'password' }]}
      />}
      {activeTool === 'repair' && <FileOpSection title="Repair PDF" endpoint="/api/pdf/repair" />}
      {activeTool === 'crop' && <FileOpSection
        title="Crop PDF"
        endpoint="/api/pdf/crop"
        outputHint="Auto-detects and trims whitespace margins on every page."
      />}
      {activeTool === 'page-numbers' && <FileOpSection
        title="Page Numbers"
        endpoint="/api/pdf/page-numbers"
        fields={[
          { name: 'position', label: 'Position (1=top-left … 9=bottom-right)', type: 'number', defaultValue: '8' },
          { name: 'startingNumber', label: 'Starting number', type: 'number', defaultValue: '1' },
        ]}
      />}
      {activeTool === 'pdfa' && <FileOpSection
        title="PDF to PDF/A"
        endpoint="/api/pdf/convert-to-pdfa"
        outputHint="Converts to PDF/A, a format designed for long-term archiving."
      />}
      {activeTool === 'image-to-pdf' && <FileOpSection
        title="JPG to PDF"
        endpoint="/api/pdf/image-to-pdf"
        fileFieldName="files"
        accept="image/*"
        multiple
        outputHint="Select one or more images; they become pages in the order selected."
      />}
      {activeTool === 'powerpoint' && <FileOpSection
        title="PDF to PowerPoint"
        endpoint="/api/pdf/convert-to-powerpoint"
        outputHint="Output is a .pptx file. LibreOffice-backed — larger files may take a while."
      />}
      {activeTool === 'excel' && <FileOpSection
        title="PDF to Excel"
        endpoint="/api/pdf/convert-to-excel"
        fields={[{ name: 'pageNumbers', label: 'Pages (e.g. "all" or "1,3-5")', defaultValue: 'all' }]}
        outputHint="Extracts tabular data only (one sheet per detected table) — not a full-fidelity converter. A PDF with no tables produces a near-empty workbook."
      />}
      {activeTool === 'office-to-pdf' && <FileOpSection
        title="Office to PDF"
        endpoint="/api/pdf/office-to-pdf"
        accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.txt"
        outputHint="Converts Word, Excel, PowerPoint, or other office documents to PDF via LibreOffice."
      />}
      {activeTool === 'pdf-markdown' && <FileOpSection
        title="PDF to Markdown"
        endpoint="/api/pdf/convert-to-markdown"
        outputHint="Output is a .md file."
      />}

      {activeTool === 'sign' && <SignSection />}
      {activeTool === 'analyze' && <AnalyzeSection />}
      {activeTool === 'form-fill' && <FormFillSection />}
      {activeTool === 'compare' && <ComparePdfSection />}
    </main>
  );
}

function ToolPageLoading({ module }: { module: string }) {
  return <main className={`module-page module-${module}`}><p className="module-kicker">Loading workspace</p></main>;
}

const PDF_TOOLS: GalleryTool[] = [
  { id: 'merge', icon: '⊕', title: 'Merge PDF', description: 'Combine PDFs in the order you choose, with an optional output name.', leaves: true },
  { id: 'split', icon: '⊘', title: 'Split PDF', description: 'Split a document after selected pages into a ZIP archive.' },
  { id: 'reorder', icon: '↕', title: 'Reorder Pages', description: 'Create a document with pages in a new order.' },
  { id: 'rotate', icon: '↻', title: 'Rotate PDF', description: 'Rotate all pages by the selected angle.' },
  { id: 'compress', icon: '◈', title: 'Compress PDF', description: 'Reduce PDF size with an optimisation level.' },
  { id: 'watermark', icon: '✎', title: 'Watermark', description: 'Add a text watermark across a PDF.' },
  { id: 'redact', icon: '■', title: 'Redact PDF', description: 'Find and redact a comma-separated list of terms.' },
  { id: 'ocr', icon: '◫', title: 'OCR Scan', description: 'Add a searchable text layer to a scanned PDF.' },
  { id: 'word', icon: 'W', title: 'PDF to Word', description: 'Convert a PDF to a Word document.' },
  { id: 'image', icon: '▧', title: 'PDF to Image', description: 'Convert a PDF into a PNG image.' },
  { id: 'html', icon: '⌘', title: 'HTML to PDF', description: 'Turn an HTML file or ZIP package into a PDF.' },
  { id: 'markdown', icon: 'M', title: 'Markdown to PDF', description: 'Render a Markdown file or ZIP package as a PDF.' },
  { id: 'sign', icon: '✦', title: 'Sign PDF', description: 'Apply a certificate-based digital signature.' },
  { id: 'analyze', icon: '?', title: 'Ask Claude', description: 'Summarize, query, extract, rewrite, or translate pasted document text.', leaves: true, cost: '~2¢' },
  { id: 'protect', icon: '🔒', title: 'Protect PDF', description: 'Add password protection to a PDF.' },
  { id: 'unlock', icon: '🔓', title: 'Unlock PDF', description: 'Remove password protection from a PDF.' },
  { id: 'repair', icon: '⚒', title: 'Repair PDF', description: 'Fix a damaged or corrupted PDF.' },
  { id: 'crop', icon: '⛶', title: 'Crop PDF', description: 'Auto-trim whitespace margins on every page.' },
  { id: 'page-numbers', icon: '#', title: 'Page Numbers', description: 'Stamp page numbers onto a PDF.' },
  { id: 'pdfa', icon: 'A', title: 'PDF to PDF/A', description: 'Convert to the long-term archival PDF/A format.' },
  { id: 'image-to-pdf', icon: '▨', title: 'JPG to PDF', description: 'Combine one or more images into a PDF.' },
  { id: 'powerpoint', icon: 'P', title: 'PDF to PowerPoint', description: 'Convert a PDF to a .pptx presentation.' },
  { id: 'excel', icon: 'X', title: 'PDF to Excel', description: 'Extract tabular data from a PDF into .xlsx.' },
  { id: 'office-to-pdf', icon: '⇄', title: 'Office to PDF', description: 'Convert Word, Excel, or PowerPoint files to PDF.' },
  { id: 'pdf-markdown', icon: 'M', title: 'PDF to Markdown', description: 'Convert a PDF to a Markdown file.' },
  { id: 'form-fill', icon: '▤', title: 'Fill PDF Form', description: 'Inspect and fill a PDF form’s fields.' },
  { id: 'compare', icon: '⇔', title: 'Compare PDF', description: 'View two PDFs side by side and highlight differences.' },
];

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'password';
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
  directDownload = false,
  directBlobUpload = false,
}: {
  title: string;
  endpoint: string;
  fileFieldName?: string;
  accept?: string;
  multiple?: boolean;
  minFiles?: number;
  fields?: FieldConfig[];
  outputHint?: string;
  directDownload?: boolean;
  directBlobUpload?: boolean;
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [files, setFiles] = useState<FileList | null>(null);
  const [orderedFiles, setOrderedFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']))
  );
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    const fileCount = directBlobUpload ? orderedFiles.length : (files?.length ?? 0);
    if (fileCount < minFiles) {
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
      if (directBlobUpload) {
        const selectedFiles = orderedFiles;
        const uploaded = await Promise.all(
          selectedFiles.map((file, index) =>
            upload(`pdf/merge-inputs/${crypto.randomUUID()}-${safePdfFilename(file.name)}`, file, {
              access: 'private',
              handleUploadUrl: '/api/pdf/upload',
              multipart: true,
              onUploadProgress: ({ percentage }) => {
                setStatus(`Uploading ${index + 1}/${selectedFiles.length} (${Math.round(percentage)}%)…`);
              },
            }),
          ),
        );
        setStatus('Merging PDFs…');
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assetKeys: uploaded.map((blob) => blob.pathname),
            outputName: outputName.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({ error: 'Unable to merge PDFs' }));
        if (!res.ok || !data.downloadUrl) {
          setStatus(`Failed: ${data.error ?? 'Unable to merge PDFs'}`);
          return;
        }
        window.location.assign(data.downloadUrl);
        setStatus('Merged PDF download started.');
        return;
      }

      const formData = new FormData();
      Array.from(files ?? []).forEach((f) => formData.append(fileFieldName, f));
      for (const f of fields) formData.append(f.name, fieldValues[f.name]);
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      if (directDownload) {
        if (!res.ok) {
          const error = await res.json().catch(() => ({ error: 'Unable to merge PDFs' }));
          setStatus(`Failed: ${error.error ?? 'unknown error'}`);
          return;
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'omnix-merged.pdf';
        link.click();
        URL.revokeObjectURL(url);
        setStatus('Merged PDF downloaded.');
        return;
      }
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

  function moveFile(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= orderedFiles.length) return;
    setOrderedFiles((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="text-xs text-gray-500">{outputHint}</p>}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          setFiles(e.target.files);
          if (directBlobUpload) setOrderedFiles(Array.from(e.target.files ?? []));
        }}
      />
      {directBlobUpload && orderedFiles.length > 0 && (
        <div className="space-y-2 rounded border border-gray-700 p-3">
          <p className="text-sm font-medium">Merge order</p>
          <p className="text-xs text-gray-400">Files merge from top to bottom.</p>
          <ol className="space-y-2">
            {orderedFiles.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center gap-2 text-sm">
                <span className="w-5 text-gray-400">{index + 1}.</span>
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <button
                  type="button"
                  className="rounded border px-2 py-1 disabled:opacity-40"
                  onClick={() => moveFile(index, -1)}
                  disabled={index === 0 || isLoading}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="rounded border px-2 py-1 disabled:opacity-40"
                  onClick={() => moveFile(index, 1)}
                  disabled={index === orderedFiles.length - 1 || isLoading}
                >
                  Down
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {directBlobUpload && (
        <div>
          <label htmlFor={`${slug}-output-name`} className="block text-sm font-medium">
            Output file name <span className="text-gray-400">(optional)</span>
          </label>
          <input
            id={`${slug}-output-name`}
            type="text"
            className="w-full border p-2"
            placeholder="omnix-merged.pdf"
            value={outputName}
            onChange={(e) => setOutputName(e.target.value)}
          />
          <p className="mt-1 text-xs text-gray-400">“.pdf” is added automatically if omitted.</p>
        </div>
      )}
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

function FormFillSection() {
  const [file, setFile] = useState<File | null>(null);
  const [fieldsJson, setFieldsJson] = useState('');
  const [valuesJson, setValuesJson] = useState('{\n  \n}');
  const [flatten, setFlatten] = useState(false);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleListFields() {
    if (!file) {
      setStatus('Select a PDF form first.');
      return;
    }
    setIsLoading(true);
    setStatus('Reading form fields…');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/pdf/form-fields', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setFieldsJson(JSON.stringify(data.fields, null, 2));
      setStatus('Fields loaded below — use their names as keys in the values JSON.');
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFill() {
    if (!file) {
      setStatus('Select a PDF form first.');
      return;
    }
    try {
      JSON.parse(valuesJson);
    } catch {
      setStatus('Values must be valid JSON, e.g. {"Name": "Ada"}');
      return;
    }
    setIsLoading(true);
    setStatus('Filling form…');
    setOutputPath('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('values', valuesJson);
      formData.append('flatten', String(flatten));
      const res = await fetch('/api/pdf/form-fill', { method: 'POST', body: formData });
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
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Fill PDF Form</h2>
      <p className="text-xs text-gray-500">
        Load a PDF with fillable form fields, inspect their names, then fill them by name.
      </p>
      <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button
        type="button"
        className="px-3 py-1 rounded border text-sm"
        onClick={handleListFields}
        disabled={isLoading}
      >
        List fields
      </button>
      {fieldsJson && (
        <pre className="whitespace-pre-wrap border p-3 bg-gray-50 text-xs max-h-64 overflow-auto">{fieldsJson}</pre>
      )}
      <label htmlFor="form-fill-values" className="block text-sm font-medium">
        Field values (JSON: field name → value)
      </label>
      <textarea
        id="form-fill-values"
        className="w-full border p-2 font-mono text-sm"
        rows={6}
        value={valuesJson}
        onChange={(e) => setValuesJson(e.target.value)}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} />
        Flatten (make filled values non-editable)
      </label>
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleFill}
        disabled={isLoading}
      >
        {isLoading ? 'Filling…' : 'Fill form'}
      </button>
      <p>{status}</p>
      {outputPath && <p className="text-sm text-gray-500">Saved to: {outputPath}</p>}
    </section>
  );
}

function safePdfFilename(filename: string) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe || 'document'}.pdf`;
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
    <section className="tool-panel space-y-3">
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
  {
    label: 'Translate',
    instruction: 'Translate this document to English, preserving its structure and formatting. Edit this instruction to translate to a different language.',
  },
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
    <section className="tool-panel space-y-3">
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
