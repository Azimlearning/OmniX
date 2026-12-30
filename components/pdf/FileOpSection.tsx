'use client';

import { useId, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';
import { firstPageImage } from '@/lib/pdf/browser';
import { ToolResult, useToolRun } from './toolRun';

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'password' | 'checkbox' | 'select';
  /** For type 'select': the value sent and what the person reads. */
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number | 'any';
}

const PDF = 'application/pdf';

export function FileOpSection({
  title,
  endpoint,
  accept = PDF,
  multiple = false,
  minFiles = 1,
  reorderable = false,
  fields = [],
  outputHint,
}: {
  title: string;
  endpoint: string;
  accept?: string;
  multiple?: boolean;
  minFiles?: number;
  /** Shows drag-to-reorder cards for the selected files (merge order, image-to-pdf page order). */
  reorderable?: boolean;
  fields?: FieldConfig[];
  outputHint?: string;
}) {
  const id = useId();
  const [files, setFiles] = useState<File[]>([]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? (field.type === 'checkbox' ? 'false' : field.options?.[0]?.value ?? '')])),
  );
  const { busy, run, reset, fail, ...result } = useToolRun();
  const noun = accept === PDF ? 'PDF' : accept.startsWith('image') ? 'image' : 'file';

  // A result belongs to the files and settings that made it, so any change takes the old one away.
  function changeFiles(next: File[]) {
    setFiles(next);
    reset();
  }

  function changeValue(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    reset();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (files.length < minFiles) {
      fail(minFiles > 1 ? `Select at least ${minFiles} ${noun}s.` : `Select ${noun === 'image' ? 'an image' : `a ${noun}`} first.`);
      return;
    }
    const empty = fields.find((field) => field.type !== 'checkbox' && field.required !== false && !values[field.name]?.trim());
    if (empty) {
      fail(`Fill in: ${empty.label}`);
      return;
    }
    const form = new FormData();
    files.forEach((file) => form.append('file', file));
    fields.forEach((field) => form.append(field.name, values[field.name] ?? ''));
    await run(endpoint, form);
  }

  return (
    <form className="tool-panel space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="tool-note">{outputHint}</p>}
      <Dropzone
        label={multiple ? `Select ${noun}s` : `Select ${noun}`}
        hint={multiple ? 'or drop them here' : 'or drop it here'}
        accept={accept}
        multiple={multiple}
        disabled={busy}
        onFilesSelected={(chosen) => changeFiles(multiple ? [...files, ...chosen] : chosen)}
      >
        {reorderable ? (
          <ReorderableFileList
            files={files}
            onReorder={changeFiles}
            onRemove={(file) => changeFiles(files.filter((entry) => entry !== file))}
            getThumbnail={noun === 'PDF' ? firstPageImage : undefined}
            disabled={busy}
            label="Order"
            hint="Drag to reorder. The first one comes first."
          />
        ) : (
          files.length > 0 && (
            <ul className="tool-files">
              {files.map((file, index) => (
                <li key={`${index}-${file.name}`}>
                  <span>{file.name}</span>
                  <button type="button" aria-label={`Remove ${file.name}`} disabled={busy} onClick={() => changeFiles(files.filter((entry) => entry !== file))}>Remove</button>
                </li>
              ))}
            </ul>
          )
        )}
      </Dropzone>
      {fields.length > 0 && <div className="space-y-3" data-tour="tool-fields">{fields.map((field) => {
        const fieldId = `${id}-${field.name}`;
        const hint = field.hint && <span id={`${fieldId}-hint`} className="tool-note">{field.hint}</span>;
        if (field.type === 'checkbox') {
          return (
            <div key={field.name}>
              <label htmlFor={fieldId} className="flex items-center gap-2 text-sm font-medium">
                <input
                  id={fieldId}
                  type="checkbox"
                  aria-describedby={field.hint ? `${fieldId}-hint` : undefined}
                  checked={values[field.name] === 'true'}
                  onChange={(e) => changeValue(field.name, e.target.checked ? 'true' : 'false')}
                />
                {field.label}
              </label>
              {hint}
            </div>
          );
        }
        const shared = {
          id: fieldId,
          className: 'w-full border p-2',
          value: values[field.name] ?? '',
          'aria-describedby': field.hint ? `${fieldId}-hint` : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => changeValue(field.name, e.target.value),
        };
        return (
          <div key={field.name}>
            <label htmlFor={fieldId} className="block text-sm font-medium">{field.label}</label>
            {field.type === 'select' ? (
              <select {...shared}>
                {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input
                {...shared}
                type={field.type ?? 'text'}
                placeholder={field.placeholder}
                min={field.min}
                max={field.max}
                step={field.step}
                autoComplete={field.type === 'password' ? 'new-password' : 'off'}
              />
            )}
            {hint}
          </div>
        );
      })}</div>}
      <button type="submit" data-tour="tool-run" disabled={busy}>{busy ? 'Brewing…' : 'Brew'}</button>
      <ToolResult {...result} />
    </form>
  );
}
