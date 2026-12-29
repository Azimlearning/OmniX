'use client';

import { useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'password' | 'checkbox';
  placeholder?: string;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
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
  blobInputPrefix = 'pdf/merge-inputs/',
  blobResponse = 'download',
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
  blobInputPrefix?: string;
  blobResponse?: 'download' | 'job';
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? (f.type === 'checkbox' ? 'false' : '')]))
  );
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (selectedFiles.length < minFiles) {
      setStatus(`Select at least ${minFiles} PDF file${minFiles > 1 ? 's' : ''}.`);
      return;
    }
    for (const f of fields) {
      if (f.type !== 'checkbox' && f.required !== false && !fieldValues[f.name]?.trim()) {
        setStatus(`Fill in: ${f.label}`);
        return;
      }
    }
    setIsLoading(true);
    setStatus('Brewing…');
    setOutputPath('');
    setJobId('');
    try {
      if (directBlobUpload) {
        const uploaded = await Promise.all(
          selectedFiles.map((file, index) =>
            upload(`${blobInputPrefix}${crypto.randomUUID()}-${safePdfFilename(file.name)}`, file, {
              access: 'private',
              handleUploadUrl: '/api/pdf/upload',
              multipart: true,
              onUploadProgress: ({ percentage }) => {
                setStatus(`Uploading ${index + 1}/${selectedFiles.length} (${Math.round(percentage)}%)…`);
              },
            }),
          ),
        );
        setStatus(blobResponse === 'job' ? 'Converting PDFs…' : 'Merging PDFs…');
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assetKeys: uploaded.map((blob) => blob.pathname),
            outputName: outputName.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({ error: 'Unable to merge PDFs' }));
        if (blobResponse === 'job') {
          if (!res.ok || !data.job?.id || !data.job.output_path) {
            setStatus(`Failed: ${data.error ?? data.job?.error ?? 'Unable to convert PDFs'}`);
            return;
          }
          setStatus('Batch ready.');
          setOutputPath(data.job.output_path);
          setJobId(data.job.id);
          return;
        }
        if (!res.ok || !data.downloadUrl) {
          setStatus(`Failed: ${data.error ?? 'Unable to merge PDFs'}`);
          return;
        }
        window.location.assign(data.downloadUrl);
        setStatus('Batch ready — download started.');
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
        setStatus('Batch ready — file downloaded.');
        return;
      }
      // A proxy, deployment error page, or a stale dev server can return HTML here. Do not turn
      // that into the unhelpful "Unexpected token '<'" network error shown to the user.
      const responseText = await res.text();
      type JobResponse = { job?: { id?: string; output_path?: string; error?: string }; error?: string; downloadUrl?: string };
      let data: JobResponse = {};
      try {
        data = JSON.parse(responseText) as JobResponse;
      } catch {
        const contentType = res.headers.get('content-type') ?? 'unknown content type';
        setStatus(
          `Failed: the server returned ${res.status} ${res.statusText || ''} (${contentType}) instead of a JSON API response. ` +
            'Restart OmniX and check the server log.',
        );
        return;
      }
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? data.error ?? 'unknown error'}`);
        return;
      }
      if (!data.job?.id || !data.job.output_path) {
        setStatus('Failed: the server completed without a downloadable result.');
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
      {fields.map((f) =>
        f.type === 'checkbox' ? (
          <label key={f.name} htmlFor={`${slug}-${f.name}`} className="flex items-center gap-2 text-sm font-medium">
            <input
              id={`${slug}-${f.name}`}
              type="checkbox"
              checked={fieldValues[f.name] === 'true'}
              onChange={(e) => setFieldValues((v) => ({ ...v, [f.name]: e.target.checked ? 'true' : 'false' }))}
            />
            {f.label}
            {f.hint && <span className="text-xs font-normal text-gray-400">— {f.hint}</span>}
          </label>
        ) : (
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
        )
      )}
      <button onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Brewing…' : 'Brew'}
      </button>
      <p>{status}</p>
      {jobId && (
        <a
          href={outputPath
            ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}`
            : `/api/workspace/download?jobId=${jobId}`}
          className="result-link"
        >
          Download result
        </a>
      )}
      {outputPath && <p className="text-xs text-gray-400">{outputPath.endsWith('.zip') ? 'Batch result (ZIP): ' : 'Saved: '}{outputPath}</p>}
    </section>
  );
}

function safePdfFilename(filename: string) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe || 'document'}.pdf`;
}
