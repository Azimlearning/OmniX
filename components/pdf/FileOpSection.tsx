'use client';

import { useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'password';
  placeholder?: string;
  defaultValue?: string;
}

// pdf.js touches `window`/canvas only once this actually runs (a drag/drop event, always
// client-side) — importing it lazily here means FileOpSection itself stays safe to render during
// SSR, unlike ComparePdf.tsx which needs a next/dynamic(ssr:false) wrapper because it imports
// pdfjs-dist at module scope.
async function renderPdfPageThumbnail(file: File): Promise<string | null> {
  try {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
    GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs';
    const doc = await getDocument({ data: await file.arrayBuffer() }).promise;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 0.3 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return canvas.toDataURL();
  } catch {
    return null;
  }
}

export function FileOpSection({
  title,
  endpoint,
  fileFieldName = 'file',
  accept = 'application/pdf',
  multiple = false,
  minFiles = 1,
  reorderable = false,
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
  /** Shows drag-to-reorder cards for the selected files (merge order, image-to-pdf page order). */
  reorderable?: boolean;
  fields?: FieldConfig[];
  outputHint?: string;
  directDownload?: boolean;
  directBlobUpload?: boolean;
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']))
  );
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (selectedFiles.length < minFiles) {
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
      selectedFiles.forEach((f) => formData.append(fileFieldName, f));
      for (const f of fields) formData.append(f.name, fieldValues[f.name]);
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      if (directDownload) {
        if (!res.ok) {
          const error = await res.json().catch(() => ({ error: 'Unable to process file' }));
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
        setStatus('File downloaded.');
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

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="text-xs text-gray-500">{outputHint}</p>}
      <Dropzone
        accept={accept}
        multiple={multiple}
        disabled={isLoading}
        onFilesSelected={setSelectedFiles}
      >
        {reorderable && multiple ? (
          <ReorderableFileList
            files={selectedFiles}
            onReorder={setSelectedFiles}
            getThumbnail={accept.includes('pdf') ? renderPdfPageThumbnail : undefined}
            disabled={isLoading}
            label={multiple ? 'Order' : undefined}
            hint="Drag to reorder — files process from top to bottom."
          />
        ) : (
          selectedFiles.length > 0 && (
            <p className="text-xs text-gray-500">
              Selected: {selectedFiles.map((f) => f.name).join(', ')}
            </p>
          )
        )}
      </Dropzone>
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
      <button onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Processing…' : title}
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
