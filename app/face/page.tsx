'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';

// MediaPipe's FaceLandmarker touches `navigator`/`window`/WASM at import time — client-only,
// same guard P2's Konva canvas uses.
const ARStage = dynamic(() => import('@/components/face/ARStage'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading camera + face model…</p>,
});

export default function FacePage() {
  return (
    <main className="p-8 space-y-10 max-w-2xl">
      <h1 className="text-2xl font-semibold">Face / AR</h1>
      <p className="text-xs text-gray-500">
        Real-time browser AR (face landmarks + filters), 100% local — no server, no upload. Photo
        face swap below goes through fal.ai (cloud).
      </p>
      <ARStage />
      <FaceSwapSection />
    </main>
  );
}

interface JobRow {
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
}

function FaceSwapSection() {
  const [sourceFace, setSourceFace] = useState<File | null>(null);
  const [targetImage, setTargetImage] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const [status, setStatus] = useState('');
  const [resultBase64, setResultBase64] = useState('');
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const canSubmit = !!sourceFace && !!targetImage && consent && !isRunning;

  async function handleSubmit() {
    if (!sourceFace || !targetImage) {
      setStatus('Select both a source face image and a target image.');
      return;
    }
    if (!consent) {
      setStatus('You must confirm the consent acknowledgement below before swapping.');
      return;
    }
    setIsRunning(true);
    setStatus('Swapping…');
    setResultBase64('');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('sourceFace', sourceFace);
      formData.append('targetImage', targetImage);
      formData.append('consent', 'true');
      formData.append('watermark', String(watermark));
      const res = await fetch('/api/face/swap', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.error ?? data.job?.error ?? 'unknown error'}`);
        setResult(data.job ?? null);
        return;
      }
      setStatus(`Done (${data.job.provider}).${data.watermarked ? ' Watermarked.' : ''}`);
      setResultBase64(data.imageBase64);
      setResult(data.job);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Face Swap (photo)</h2>
      <p className="text-xs text-gray-500">
        Swaps the face from one photo onto another via fal.ai. Face-swap of real people carries
        deepfake-misuse risk — read the consent note before continuing.
      </p>

      <div>
        <label className="block text-sm font-medium">Source face (the face to use)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setSourceFace(e.target.files?.[0] ?? null)}
        />
      </div>
      <div>
        <label className="block text-sm font-medium">Target image (the photo to put it into)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setTargetImage(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>
            I confirm I have the right to use these images, and understand this will generate a
            synthetic (AI-altered) image of a person's face. I will not use this to impersonate,
            defraud, or create non-consensual content involving a real, identifiable person.
          </span>
        </label>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={watermark}
          onChange={(e) => setWatermark(e.target.checked)}
        />
        <span>
          Add a visible "AI-GENERATED" watermark + metadata tag to the output (recommended, on by
          default).
        </span>
      </label>

      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={!canSubmit}
      >
        {isRunning ? 'Swapping…' : 'Swap face'}
      </button>
      {status && <p className="text-sm">{status}</p>}
      {result?.output_path && (
        <p className="text-xs text-gray-500">
          Saved to: {result.output_path}
          {result.provider ? ` · ${result.provider}` : ''}
          {result.cost_estimate ? ` · est. $${result.cost_estimate.toFixed(4)}` : ''}
        </p>
      )}
      {resultBase64 && (
        <img
          src={`data:image/png;base64,${resultBase64}`}
          alt="Face swap result"
          className="max-w-full border"
        />
      )}
    </section>
  );
}
