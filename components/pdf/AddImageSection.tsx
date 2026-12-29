'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ToolResult, useToolRun } from './toolRun';

const FIELDS = [
  { name: 'scale', label: 'Image size (%)', min: 1, max: 400 },
  { name: 'x', label: 'From the left (points, 72 to an inch)', min: 0, max: 20000 },
  { name: 'y', label: 'From the bottom (points)', min: 0, max: 20000 },
] as const;

export function AddImageSection() {
  const [pdf, setPdf] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [values, setValues] = useState({ scale: '25', x: '36', y: '36' });
  const { busy, run, reset, fail, ...result } = useToolRun();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!pdf || !image) return fail('Select both a PDF and an image.');
    const form = new FormData();
    form.append('file', pdf);
    form.append('image', image);
    Object.entries(values).forEach(([name, value]) => form.append(name, value));
    await run('/api/pdf/add-image', form, 'Image added.');
  }

  return (
    <form className="tool-panel space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">Add Image</h2>
      <p className="tool-note">Places one image, such as a logo or a scanned signature, on every page.</p>
      <Dropzone label="Select PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([file]) => { setPdf(file); reset(); }}>
        {pdf && <p className="tool-note">PDF: {pdf.name}</p>}
      </Dropzone>
      <Dropzone label="Select image" hint="or drop it here" accept="image/*" disabled={busy} onFilesSelected={([file]) => { setImage(file); reset(); }}>
        {image && <p className="tool-note">Image: {image.name}</p>}
      </Dropzone>
      {FIELDS.map((field) => (
        <label key={field.name} className="block text-sm font-medium">
          {field.label}
          <input type="number" min={field.min} max={field.max} className="mt-1 block w-full border p-2" value={values[field.name]} onChange={(event) => { setValues({ ...values, [field.name]: event.target.value }); reset(); }} />
        </label>
      ))}
      <button type="submit" disabled={busy}>{busy ? 'Brewing…' : 'Brew'}</button>
      <ToolResult {...result} />
    </form>
  );
}
