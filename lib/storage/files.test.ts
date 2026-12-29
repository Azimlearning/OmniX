import { expect, test } from 'bun:test';
import { attachment, downloadResponse, safeFileName } from './files';
import { assertAssetKey } from './types';

test('names from any computer become valid asset keys', () => {
  for (const name of ['a:b?.pdf', '../../etc/passwd', 'C:\\Users\\me\\report.pdf', '..', '', '  .pdf', 'résumé 履歴書.pdf', `${'x'.repeat(400)}.pdf`]) {
    const safe = safeFileName(name);
    expect(() => assertAssetKey(`pdf/${safe}`)).not.toThrow();
    expect(safe.length).toBeLessThan(120);
  }
  expect(safeFileName('C:\\Users\\me\\report.pdf')).toBe('report.pdf');
  expect(safeFileName('résumé 履歴書.pdf')).toBe('résumé 履歴書.pdf');
  expect(safeFileName(`${'x'.repeat(400)}.pdf`)).toEndWith('.pdf');
});

test('a non-English file name can be sent as a download and read back', () => {
  const response = downloadResponse(Buffer.from('hi'), '履歴書 "final".pdf');
  const header = response.headers.get('content-disposition')!;
  expect(decodeURIComponent(header.split("filename*=UTF-8''")[1])).toBe('履歴書 "final".pdf');
  expect(response.headers.get('content-type')).toBe('application/pdf');
  expect(attachment('履歴書.pdf')).toContain('filename="download.pdf"');
});
