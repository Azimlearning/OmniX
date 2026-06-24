'use client';
import dynamic from 'next/dynamic';

// MediaPipe's FaceLandmarker touches `navigator`/`window`/WASM at import time — client-only,
// same guard P2's Konva canvas uses.
const ARStage = dynamic(() => import('@/components/face/ARStage'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading camera + face model…</p>,
});

export default function FacePage() {
  return (
    <main className="p-8 space-y-6 max-w-2xl">
      <h1 className="text-2xl font-semibold">Face / AR</h1>
      <p className="text-xs text-gray-500">
        Real-time browser AR (face landmarks + filters), 100% local — no server, no upload. Photo/video
        face swap (cloud) is a planned follow-on.
      </p>
      <ARStage />
    </main>
  );
}
