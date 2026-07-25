'use client';
import { Suspense, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ToolGallery, type GalleryTool } from '@/components/tools/ToolGallery';

// MediaPipe's FaceLandmarker touches `navigator`/`window`/WASM at import time — client-only,
// same guard P2's Konva canvas uses.
const ARStage = dynamic(() => import('@/components/face/ARStage'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading camera + face model…</p>,
});

export default function FacePage() {
  return <Suspense fallback={<ToolPageLoading />}><FacePageContent /></Suspense>;
}

function FacePageContent() {
  const activeTool = useSearchParams().get('tool');
  if (!activeTool) return <ToolGallery module="face" title="Face / AR" description="Choose a focused workspace. AR stays in your browser; face swaps are consent-gated and use a cloud provider." tools={FACE_TOOLS} />;
  const toolName = FACE_TOOLS.find((tool) => tool.id === activeTool)?.title ?? 'Face Tool';
  return (
    <main className="module-page module-face focused-tool-page space-y-6">
      <Link className="back-link" href="/face">← All Face tools</Link>
      <p className="module-kicker">Face / AR · focused workspace</p>
      <h1>{toolName}</h1>
      {activeTool === 'ar' && <><p className="text-sm text-gray-500">Runs entirely in your browser: no server and no upload.</p><ARStage /></>}
      {activeTool === 'swap-photo' && <FaceSwapSection />}
      {activeTool === 'swap-video' && <FaceSwapVideoSection />}
    </main>
  );
}

function ToolPageLoading() {
  return <main className="module-page module-face"><p className="module-kicker">Loading workspace</p></main>;
}

const FACE_TOOLS: GalleryTool[] = [
  { id: 'ar', icon: '☺', title: 'AR Filter', description: 'Real-time face landmarks and filters in your browser.' },
  { id: 'swap-photo', icon: '⇄', title: 'Face Swap Photo', description: 'Create a consent-gated, watermarked face-swap image.', leaves: true, cost: '~11¢' },
  { id: 'swap-video', icon: '▣', title: 'Face Swap Video', description: 'Queue a consent-gated video face-swap job.', leaves: true, cost: '~11¢' },
];

function FaceSwapVideoSection() {
  const [sourceFace, setSourceFace] = useState<File | null>(null);
  const [targetVideo, setTargetVideo] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const [gpu, setGpu] = useState(false);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function poll(jobId: string) {
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const response = await fetch(`/api/jobs/${jobId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not read job status');
      setProgress(data.progress);
      setResult(data.job);
      if (data.job.status === 'done') return data.job;
      if (data.job.status === 'failed') throw new Error(data.job.error ?? 'Video face swap failed');
    }
  }

  async function handleSubmit() {
    if (!sourceFace || !targetVideo || !consent) return;
    setIsRunning(true); setResult(null); setProgress(0); setStatus('Uploading and queueing swap…');
    try {
      const form = new FormData();
      form.append('sourceFace', sourceFace); form.append('targetVideo', targetVideo);
      form.append('consent', 'true'); form.append('watermark', String(watermark));
      if (gpu) form.append('force', 'gpu');
      const response = await fetch('/api/face/swap-video', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not start video face swap');
      setStatus('Processing…');
      const job = await poll(data.jobId);
      setStatus(`Done (${job.provider}).${data.watermarked ? ' Watermarked.' : ''}`);
    } catch (error) {
      setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally { setIsRunning(false); }
  }

  return <section className="tool-panel space-y-3">
    <h2 className="text-lg font-medium">Face Swap (video)</h2>
    <p className="text-xs text-gray-500">Replace a person in a video using a reference face. This is a long-running cloud/GPU job; the original audio is kept where the provider supports it.</p>
    <div><label className="block text-sm font-medium">Reference face image</label><input type="file" accept="image/*" onChange={(e) => setSourceFace(e.target.files?.[0] ?? null)} /></div>
    <div><label className="block text-sm font-medium">Target video</label><input type="file" accept="video/*" onChange={(e) => setTargetVideo(e.target.files?.[0] ?? null)} /></div>
    <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm"><label className="flex items-start gap-2"><input className="mt-1" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I confirm I have the right to use the face and video, and will not use this synthetic result for impersonation, fraud, or non-consensual content.</span></label></div>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} /><span>Add visible AI-GENERATED watermark (on by default).</span></label>
    <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={gpu} onChange={(e) => setGpu(e.target.checked)} /><span>Use Cloud-GPU FaceFusion lane <span className="block text-xs text-gray-500">Requires your deployed FaceFusion worker and RUNPOD_FACE_ENDPOINT_ID. It is billed per second.</span></span></label>
    <button className="rounded bg-blue-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={!sourceFace || !targetVideo || !consent || isRunning} onClick={handleSubmit}>{isRunning ? 'Processing…' : 'Swap video face'}</button>
    {progress !== null && isRunning && <p className="text-sm">Progress: {Math.round(progress)}%</p>}
    {status && <p className="text-sm">{status}</p>}
    {result?.output_path && <p className="text-xs text-gray-500">Saved to: {result.output_path}{result.cost_estimate != null ? ` · est. $${result.cost_estimate.toFixed(4)}` : ''}</p>}
  </section>;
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
    <section className="tool-panel space-y-3">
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
