'use client';

import dynamic from 'next/dynamic';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

// MediaPipe's FaceLandmarker touches `navigator`/`window`/WASM at import time — client-only,
// same guard P2's Konva canvas uses.
const ARStage = dynamic(() => import('@/components/face/ARStage'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading camera + face model…</p>,
});

export default function ArFilterPage() {
  return (
    <ToolPageShell module="face" moduleLabel="Face" title="AR Filter" backHref="/face">
      <p className="text-sm text-gray-500">Runs entirely in your browser: no server and no upload.</p>
      <ARStage />
    </ToolPageShell>
  );
}
