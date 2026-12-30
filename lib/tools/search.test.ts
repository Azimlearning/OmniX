import { expect, test } from 'bun:test';
import { PDF_TOOLS } from './pdf';
import { searchTools } from './search';

test('everyday words find the right tool first', () => {
  const first = (query: string) => searchTools(PDF_TOOLS, query)[0]?.id;
  expect(first('shrink')).toBe('compress');
  expect(first('combine pdf')).toBe('merge');
  expect(first('PDF to Word')).toBe('word');
  expect(first('black out')).toBe('redact');
  expect(first('delete comments')).toBe('remove-annotations');
  expect(searchTools(PDF_TOOLS, 'password').map((tool) => tool.id)).toEqual(expect.arrayContaining(['protect', 'unlock']));
  expect(searchTools(PDF_TOOLS, 'zzz')).toEqual([]);
  expect(searchTools(PDF_TOOLS, '  ')).toHaveLength(PDF_TOOLS.length);
});
