import { test, expect } from 'bun:test';
import { renderOptionsError } from './limits';

const ok = { text: 'Hi', fps: 30, width: 1280, height: 720, durationInFrames: 60 };

test('render sizes that would exhaust the machine or break H.264 are refused', () => {
  expect(renderOptionsError(ok)).toBeNull();
  for (const bad of [{ width: 100000 }, { height: 721 }, { fps: 1000 }, { fps: 0 }, { durationInFrames: 601 }, { durationInFrames: 1.5 }, { text: '' }]) {
    expect(renderOptionsError({ ...ok, ...bad })).toBeString();
  }
});
