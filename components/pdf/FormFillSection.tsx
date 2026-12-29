'use client';

import { useId, useState } from 'react';
import type { FormField } from '@/lib/boas-pdf/forms';
import { Dropzone } from '@/components/tools/Dropzone';
import { ToolResult, useToolRun } from './toolRun';

export function FormFillSection() {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flatten, setFlatten] = useState(false);
  const { busy, run, reset, fail, ...result } = useToolRun();

  async function choose(chosen: File) {
    setFile(chosen);
    setFields([]);
    setAnswers({});
    const form = new FormData();
    form.append('file', chosen);
    const data = await run('/api/pdf/form-fields', form, '');
    if (!data) return;
    const found = (data.fields as FormField[]).filter((field) => field.type !== 'signature' && field.type !== 'button');
    setFields(found);
    if (!found.length) fail('This PDF has no form fields to fill in. Use Add Text to write on it instead.');
  }

  function answer(name: string, value: string) {
    setAnswers((current) => ({ ...current, [name]: value }));
    reset();
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return fail('Select a PDF form first.');
    const form = new FormData();
    form.append('file', file);
    form.append('values', JSON.stringify(answers));
    form.append('flatten', String(flatten));
    await run('/api/pdf/form-fill', form);
  }

  return (
    <form className="tool-panel space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">Fill PDF Form</h2>
      <p className="tool-note">Select a PDF with fillable fields and they appear below, ready to fill in.</p>
      <Dropzone label="Select PDF form" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([chosen]) => void choose(chosen)}>
        {file && <p className="tool-note">Selected: {file.name}</p>}
      </Dropzone>
      {fields.map((field, index) => {
        const fieldId = `${id}-${index}`;
        const value = answers[field.name] ?? field.value;
        if (field.type === 'checkbox') {
          return (
            <label key={field.name} htmlFor={fieldId} className="flex items-center gap-2 text-sm font-medium">
              <input id={fieldId} type="checkbox" checked={value === 'true'} onChange={(event) => answer(field.name, String(event.target.checked))} />
              {field.name}
            </label>
          );
        }
        return (
          <div key={field.name}>
            <label htmlFor={fieldId} className="block text-sm font-medium">{field.name}</label>
            {field.type === 'choice' ? (
              <select id={fieldId} className="w-full border p-2" value={value} onChange={(event) => answer(field.name, event.target.value)}>
                <option value="">Not answered</option>
                {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : field.multiline ? (
              <textarea id={fieldId} rows={4} className="w-full border p-2" value={value} onChange={(event) => answer(field.name, event.target.value)} />
            ) : (
              <input id={fieldId} className="w-full border p-2" value={value} onChange={(event) => answer(field.name, event.target.value)} />
            )}
          </div>
        );
      })}
      {fields.length > 0 && (
        <>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={flatten} onChange={(event) => { setFlatten(event.target.checked); reset(); }} />
            Lock the answers so they can&rsquo;t be changed
          </label>
          <button type="submit" disabled={busy}>{busy ? 'Brewing…' : 'Brew'}</button>
        </>
      )}
      <ToolResult {...result} />
    </form>
  );
}
