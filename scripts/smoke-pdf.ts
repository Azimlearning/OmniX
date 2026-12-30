// Sends a real file through the PDF tools of a running, built app. The unit tests cannot see faults
// that only exist after bundling, such as a font or decoder the build left behind.
//   bun run build && bun run start, then: bun run smoke [http://localhost:3000]
import { pdfWith } from '../lib/boas-pdf/fixtures';

const base = process.argv[2] ?? 'http://localhost:3000';
const tools: Array<[tool: string, fields?: Record<string, string>]> = [
  ['compress', { optimizeLevel: '5' }],
  ['convert-to-word'],
  ['convert-to-excel'],
  ['convert-to-powerpoint'],
  ['convert-to-markdown'],
  ['convert-to-image', { format: 'png' }],
  ['ocr'],
  ['redact', { listOfText: 'total' }],
  ['add-text', { text: 'Zażółć Привет' }],
  ['watermark', { watermarkText: 'DRAFT' }],
  ['protect', { password: 'smoke' }],
  ['sanitize'],
];

const pdf = await pdfWith(['Invoice total 120', 'Second page']);
const results = await Promise.all(tools.map(async ([tool, fields = {}]) => {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(pdf.buffer)], { type: 'application/pdf' }), pdf.name);
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  const response = await fetch(`${base}/api/pdf/${tool}`, { method: 'POST', body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return `FAIL ${tool}: ${response.status} ${data.error ?? data.job?.error ?? ''}`;
  const file = await fetch(`${base}/api/workspace/download?key=${encodeURIComponent(data.job.output_path)}`);
  const size = (await file.arrayBuffer()).byteLength;
  return file.ok && size ? `ok   ${tool} (${size} bytes)` : `FAIL ${tool}: the result could not be downloaded`;
}));
console.log(results.join('\n'));
if (results.some((line) => line.startsWith('FAIL'))) process.exit(1);
