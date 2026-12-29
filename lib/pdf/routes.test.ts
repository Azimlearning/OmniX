import { afterAll, beforeEach, expect, mock, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { NextRequest } from 'next/server';
import { listFormFields } from '@/lib/boas-pdf';
import { pdfWith } from '@/lib/boas-pdf/fixtures';
import { extractPageTexts } from '@/lib/boas-pdf/text';
import { assetStore } from '@/lib/storage';
import { fieldsToStage } from './client';
import { stagedFileName, stagedKey } from './staged';

// Runs the real routes against a throwaway database and folder.
const workspace = mkdtempSync(join(tmpdir(), 'omnix-routes-'));
process.env.OMNIX_WORKSPACE_DIR = workspace;
delete process.env.OMNIX_STORAGE_MODE;
delete process.env.OMNIX_DB_MODE;
const db = new Database(':memory:');
db.exec(readFileSync(join(import.meta.dir, '../db/schema.sql'), 'utf-8'));
mock.module('@/lib/db/client', () => ({ db }));

const routes = join(import.meta.dir, '../../app/api/pdf');
const jobs = () => db.query('SELECT type, status FROM jobs').all() as Array<{ type: string; status: string }>;

beforeEach(() => db.exec('DELETE FROM jobs'));
afterAll(() => rmSync(workspace, { recursive: true, force: true }));

async function call(route: string, fields: Record<string, string | File | File[]>) {
  const { POST } = await import(join(routes, route, 'route.ts'));
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) for (const entry of [value].flat()) form.append(name, entry);
  const response: Response = await POST(new NextRequest('http://localhost/api', { method: 'POST', body: form }));
  return { status: response.status, body: await response.json() };
}

async function download(key: string) {
  const { GET } = await import('../../app/api/workspace/download/route');
  return GET(new NextRequest(`http://localhost/api/workspace/download?key=${encodeURIComponent(key)}`));
}

const file = async (pages: string[], name = 'report.pdf') => new File([new Uint8Array((await pdfWith(pages, name)).buffer)], name, { type: 'application/pdf' });

test('upload, convert, download: the result is right and the job is recorded', async () => {
  const { status, body } = await call('reverse', { file: await file(['One', 'Two'], '履歴書.pdf') });
  expect(status).toBe(200);
  expect(jobs()).toEqual([{ type: 'reverse', status: 'done' }]);
  const response = await download(body.job.output_path);
  expect(response.headers.get('content-type')).toBe('application/pdf');
  expect(decodeURIComponent(response.headers.get('content-disposition')!)).toContain('履歴書.pdf');
  expect((await extractPageTexts({ name: 'x.pdf', buffer: Buffer.from(await response.arrayBuffer()) })).map((text) => text.trim())).toEqual(['Two', 'One']);
});

test('several files come back as one ZIP without losing any that share a name', async () => {
  const { body } = await call('reverse', { file: [await file(['One']), await file(['Two'])] });
  expect(body.job.output_path).toEndWith('reverse.zip');
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await (await download(body.job.output_path)).arrayBuffer());
  expect(Object.keys(zip.files)).toHaveLength(2);
});

test('mistakes get a sentence to act on, and never a server error', async () => {
  const pdf = await file(['One']);
  const cases: Array<[string, Record<string, string | File>, number, RegExp]> = [
    ['rotate', { angle: '90' }, 400, /Choose at least one file/],
    ['rotate', { file: pdf, angle: '45' }, 400, /90, 180 or 270/],
    ['rotate', { file: new File(['x'], 'photo.png'), angle: '90' }, 400, /photo\.png/],
    ['rotate', { file: new File(['x'], 'fake.pdf'), angle: '90' }, 422, /fake\.pdf/],
    ['merge', { file: pdf }, 400, /two PDFs/],
    ['remove-pages', { file: pdf, pages: '9' }, 422, /page/i],
    ['compress', { file: pdf, optimizeLevel: '12' }, 400, /1 to 9/],
    ['split', { file: pdf, ranges: '[{"from":"x"}]' }, 400, /range/],
    ['form-fill', { file: pdf, values: '[]' }, 400, /answers/],
    ['sign', { file: pdf, certType: 'JKS' }, 400, /certificate type/],
    ['split-by-bookmarks', { file: pdf }, 422, /bookmark/i],
    ['reverse', { fileKey: 'pdf/merge/someone-elses/result.pdf' }, 400, /Upload it again/],
  ];
  for (const [route, fields, status, message] of cases) {
    const result = await call(route, fields);
    expect({ route, status: result.status }).toEqual({ route, status });
    expect(result.body.error).toMatch(message);
  }
});

test('a typed 0 is kept, not swapped for the default', async () => {
  const { default: sharp } = await import('sharp');
  const image = new File([new Uint8Array(await sharp({ create: { width: 40, height: 40, channels: 3, background: '#000' } }).png().toBuffer())], 'dot.png');
  const { body } = await call('add-image', { file: await file(['One']), image, x: '0', y: '0', scale: '100' });
  const { pdfToImages } = await import('@/lib/boas-pdf');
  const [{ data }] = await pdfToImages({ name: 'x.pdf', buffer: Buffer.from(await (await download(body.job.output_path)).arrayBuffer()) }, { dpi: 72 });
  expect([...(await sharp(data).removeAlpha().extract({ left: 2, top: 597, width: 1, height: 1 }).raw().toBuffer())]).toEqual([0, 0, 0]);
});

test('large files sent by way of storage keep their name and are cleaned up', async () => {
  const key = stagedKey('Big report.pdf');
  expect(stagedFileName(key)).toBe('Big report.pdf');
  const put = async () => assetStore().put({ key, data: (await pdfWith(['One', 'Two'])).buffer, contentType: 'application/pdf' });
  await put();
  const good = await call('reverse', { fileKey: key });
  expect(good.body.job.output_path).toEndWith('/Big report.pdf');
  expect(existsSync(join(workspace, key))).toBe(false);
  await put();
  expect((await call('rotate', { fileKey: key, angle: '1' })).status).toBe(400);
  expect(existsSync(join(workspace, key))).toBe(false);
});

test('only big fields travel by storage, so a private key never does', () => {
  const MB = 1024 * 1024;
  expect([...fieldsToStage(new Map([['file', 3 * MB], ['p12File', 4000]]))]).toEqual([]);
  expect([...fieldsToStage(new Map([['p12File', 4000], ['file', 9 * MB]]))]).toEqual(['file']);
});

test('downloads cannot leave the workspace', async () => {
  for (const key of ['../../secret.txt', '/etc/passwd', 'C:\\Windows\\win.ini', 'pdf/../../x']) expect((await download(key)).status).toBe(400);
  expect((await download('pdf/none/missing.pdf')).status).toBe(404);
});

test('every PDF tool in the gallery has a page, and every page a route', async () => {
  const { PDF_TOOLS } = await import('@/lib/tools/pdf');
  const pages = join(import.meta.dir, '../../app/pdf');
  const folders = readdirSync(pages, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  expect(PDF_TOOLS.map((tool) => tool.id).sort()).toEqual(folders);
  for (const folder of folders) {
    const endpoint = /endpoint="\/api\/pdf\/([^"]+)"/.exec(readFileSync(join(pages, folder, 'page.tsx'), 'utf8'))?.[1];
    if (endpoint) expect(existsSync(join(routes, endpoint, 'route.ts'))).toBe(true);
  }
});

test('form fields reach the screen with their current answers', async () => {
  const { PDFDocument } = await import('@cantoo/pdf-lib');
  const pdf = await PDFDocument.create();
  const field = pdf.getForm().createTextField('Full name');
  field.setText('Ada');
  field.addToPage(pdf.addPage(), { x: 10, y: 10, width: 100, height: 20 });
  const form = new File([new Uint8Array(await pdf.save())], 'form.pdf');
  const { body } = await call('form-fields', { file: form });
  expect(body.fields).toMatchObject([{ name: 'Full name', type: 'text', value: 'Ada' }]);
  const filled = await call('form-fill', { file: form, values: JSON.stringify({ 'Full name': 'Grace' }) });
  const saved = Buffer.from(await (await download(filled.body.job.output_path)).arrayBuffer());
  expect((await listFormFields({ name: 'form.pdf', buffer: saved }))[0].value).toBe('Grace');
});
