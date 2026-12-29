import { describe, expect, test } from 'bun:test';
import { compileContinuation, compileSeedancePrompt, planSeedanceSequence } from './director';

describe('seedance director', () => {
  test('compiles one directed beat with reference roles', () => {
    const prompt = compileSeedancePrompt({
      intent: 'the realization lands in stillness', subject: 'a woman at a window',
      action: 'she lowers the letter and her hands go still', endpoint: 'hold on the still hands',
      references: [{ tag: '@Image1', role: 'identity', description: 'face and wardrobe' }],
    });
    expect(prompt).toContain('One visible beat');
    expect(prompt).toContain('@Image1=identity');
    expect(prompt).toContain('hold on the still hands');
  });

  test('plans clips with explicit continuation anchors', () => {
    const plan = planSeedanceSequence({ title: 'Launch', intent: 'build anticipation', subject: 'a watch', beats: ['the box opens', 'the watch catches light'] });
    expect(plan.clips).toHaveLength(2);
    expect(plan.clips[0].endpoint).toContain('anchor');
  });

  test('continues from observed footage', () => {
    expect(compileContinuation({ observedEnding: 'the door is half open', nextAction: 'a hand pushes it wider', endpoint: 'reveal the lit room' })).toContain('half open');
  });

  test('refuses missing or malformed input instead of writing "undefined" into a prompt', () => {
    expect(() => compileContinuation({ observedEnding: '', nextAction: 'x', endpoint: 'y' })).toThrow('subject');
    expect(() => compileSeedancePrompt({} as never)).toThrow('intent');
    expect(() => planSeedanceSequence({ title: 't', intent: 'i', subject: 's', beats: 'no' as never })).toThrow('beats');
  });
});
