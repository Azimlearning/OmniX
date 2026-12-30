import { expect, test } from 'bun:test';
import { parseSubtitles } from './subtitles';

test('reads SRT, VTT and ASS into the same words and times', () => {
  const expected = [{ start: 1, end: 2.5, text: 'Hello, you' }, { start: 61, end: 62, text: 'Two\nlines' }];
  expect(parseSubtitles('\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hello</i>, you\r\n\r\n2\r\n00:01:01,000 --> 00:01:02,000\r\nTwo\r\nlines\r\n')).toEqual(expected);
  expect(parseSubtitles('WEBVTT\n\n00:01.000 --> 00:02.500 align:start\nHello, you\n\n01:01.000 --> 01:02.000\nTwo\nlines')).toEqual(expected);
  expect(parseSubtitles('[Events]\nDialogue: 0,0:00:01.00,0:00:02.50,Default,,0,0,0,,{\\b1}Hello, you\nDialogue: 0,0:01:01.00,0:01:02.00,Default,,0,0,0,,Two\\Nlines')).toEqual(expected);
  expect(parseSubtitles('not a subtitle file')).toEqual([]);
});
