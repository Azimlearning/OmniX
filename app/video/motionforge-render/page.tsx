'use client';

// Headless capture target for lib/motionforge/renderer.ts (Playwright). Deliberately ignores the
// root layout's header chrome — the renderer screenshots the #motionforge-stage element directly
// (Playwright element screenshots crop to the locator, so the surrounding page doesn't matter), so
// there is no need for a second root layout just to strip the nav bar.
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FrameProvider } from '@/components/video/motionforge/core/context';
import { KineticTypography } from '@/components/video/motionforge/animations/KineticTypography';

declare global {
  interface Window {
    __omnixSetFrame?: (frame: number) => void;
    __omnixRenderReady?: boolean;
  }
}

function Stage() {
  const params = useSearchParams();
  const text = params.get('text') ?? 'Hello OmniX';
  const fps = Number(params.get('fps') ?? 30);
  const width = Number(params.get('width') ?? 1280);
  const height = Number(params.get('height') ?? 720);
  const durationInFrames = Number(params.get('durationInFrames') ?? 60);
  const initialFrame = Number(params.get('frame') ?? 0);
  // Track a generation counter alongside frame: the renderer's first capture call sets frame to
  // its already-current value (frame 0 on first load), and React bails out of re-rendering when
  // setState is called with an unchanged value — which would mean the readiness effect below never
  // reruns and __omnixRenderReady stays false forever. Keying that effect on a monotonically
  // increasing gen (not frame) guarantees it always reruns regardless of whether frame repeats.
  const [state, setState] = useState({ frame: initialFrame, gen: 0 });

  useEffect(() => {
    window.__omnixRenderReady = false;
    window.__omnixSetFrame = (f: number) => {
      window.__omnixRenderReady = false;
      setState((s) => ({ frame: f, gen: s.gen + 1 }));
    };
    return () => {
      delete window.__omnixSetFrame;
      delete window.__omnixRenderReady;
    };
  }, []);

  useEffect(() => {
    // Signal ready only after this frame's paint has committed, so the renderer's
    // waitForFunction can't observe a stale "ready" flag from the previous frame.
    const id = requestAnimationFrame(() => {
      window.__omnixRenderReady = true;
    });
    return () => cancelAnimationFrame(id);
  }, [state.gen]);

  return (
    <div
      id="motionforge-stage"
      style={{
        width,
        height,
        background: 'black',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <FrameProvider fps={fps} durationInFrames={durationInFrames} width={width} height={height} initialFrame={state.frame}>
        <KineticTypography text={text} />
      </FrameProvider>
    </div>
  );
}

export default function MotionForgeRenderPage() {
  return (
    <main style={{ margin: 0, padding: 0 }}>
      <Suspense fallback={null}>
        <Stage />
      </Suspense>
    </main>
  );
}
