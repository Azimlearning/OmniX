'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserResult, type MadeFile } from '@/components/video/BrowserResult';
import { rememberJob } from '@/lib/home/visitor-history';

export function MotionForgeSection() {
  const [text, setText] = useState('Hello OmniX');
  const [durationInFrames, setDurationInFrames] = useState('60');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [made, setMade] = useState<MadeFile | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Stop drawing when the page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function handleSubmit() {
    if (!text.trim()) {
      setStatus('Enter text to animate.');
      return;
    }
    setIsRunning(true);
    setStatus('Drawing the frames…');
    setMade(null);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { kineticText } = await import('@/lib/video/browser/media');
      setMade(await kineticText(text, Number(durationInFrames), { signal: controller.signal, onProgress: setProgress }));
      rememberJob('video', 'motionforge-render');
      setStatus('Done.');
    } catch (err) {
      if (!controller.signal.aborted) setStatus(`Failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Moving text</h2>
      <p className="text-xs text-gray-500">
        Letters rise and fade in one after another, white on black. Up to 600 frames, which is 20 seconds.
      </p>
      <label htmlFor="mf-text" className="block text-sm font-medium">Text</label>
      <input
        id="mf-text"
        className="w-full border p-2"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <label htmlFor="mf-frames" className="block text-sm font-medium">Length in frames (30 make one second)</label>
      <input
        id="mf-frames"
        type="number"
        className="w-full border p-2"
        value={durationInFrames}
        onChange={(e) => setDurationInFrames(e.target.value)}
      />
      <button onClick={handleSubmit} disabled={isRunning}>
        {isRunning ? 'Rendering…' : 'Render'}
      </button>
      {progress != null && isRunning && (
        <div className="w-full bg-gray-200 rounded h-2 overflow-hidden">
          <div className="bg-blue-600 h-2" style={{ width: `${progress}%` }} />
        </div>
      )}
      <p className="text-sm">{status}</p>
      {made && <BrowserResult file={made} />}
    </section>
  );
}
