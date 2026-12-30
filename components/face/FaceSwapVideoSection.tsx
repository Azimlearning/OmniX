'use client';

import { useEffect, useRef, useState } from 'react';
import { pollJob, readJson, type JobRow } from '@/lib/video/poll-client';
import { VIDEO_IN_BROWSER } from '@/lib/site';
import { DownloadLink } from '@/components/video/DownloadLink';
import { Dropzone } from '@/components/tools/Dropzone';

export function FaceSwapVideoSection() {
  const [sourceFace, setSourceFace] = useState<File | null>(null);
  const [targetVideo, setTargetVideo] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const [gpu, setGpu] = useState(false);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  // Stop polling when the page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function handleSubmit() {
    if (!sourceFace || !targetVideo || !consent) return;
    setIsRunning(true); setResult(null); setProgress(0); setStatus('Uploading and queueing swap…');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const form = new FormData();
      form.append('sourceFace', sourceFace); form.append('targetVideo', targetVideo);
      form.append('consent', 'true'); form.append('watermark', String(watermark));
      if (gpu) form.append('force', 'gpu');
      const response = await fetch('/api/face/swap-video', { method: 'POST', body: form });
      const data = await readJson(response);
      if (!response.ok) throw new Error(data.error ?? 'Could not start video face swap');
      setStatus('Processing…');
      const job = await pollJob(`/api/jobs/${data.jobId}`, { signal: controller.signal, onProgress: setProgress });
      setResult(job);
      if (job.status === 'failed') throw new Error(job.error ?? 'Video face swap failed');
      setStatus(`Done (${job.provider}).${data.watermarked ? ' Watermarked.' : ''}`);
    } catch (error) {
      if (controller.signal.aborted) return;
      setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally { setIsRunning(false); }
  }

  if (VIDEO_IN_BROWSER) {
    return <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Face Swap (video)</h2>
      <p>This one only works in a copy of OmniX on your own computer. Every swapped video must carry an AI label, and the tool that adds it does not run on this website.</p>
    </section>;
  }

  return <section className="tool-panel space-y-3">
    <h2 className="text-lg font-medium">Face Swap (video)</h2>
    <p className="text-xs text-gray-500">Replace a person in a video using a reference face. This is a long-running cloud/GPU job; the original audio is kept where the provider supports it.</p>
    <div>
      <p className="field-label">Reference face image</p>
      <Dropzone label="Select photo" hint="or drop it here" accept="image/*" disabled={isRunning} onFilesSelected={(files) => setSourceFace(files[0] ?? null)}>
        {sourceFace && <p className="text-xs text-gray-500">Selected: {sourceFace.name}</p>}
      </Dropzone>
    </div>
    <div>
      <p className="field-label">Target video</p>
      <Dropzone label="Select video" hint="or drop it here" accept="video/*" disabled={isRunning} onFilesSelected={(files) => setTargetVideo(files[0] ?? null)}>
        {targetVideo && <p className="text-xs text-gray-500">Selected: {targetVideo.name}</p>}
      </Dropzone>
    </div>
    <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm"><label className="flex items-start gap-2"><input className="mt-1" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I confirm I have the right to use the face and video, and will not use this synthetic result for impersonation, fraud, or non-consensual content.</span></label></div>
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} /><span>Add visible AI-GENERATED watermark (on by default).</span></label>
    <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={gpu} onChange={(e) => setGpu(e.target.checked)} /><span>Use Cloud-GPU FaceFusion lane <span className="block text-xs text-gray-500">Requires your deployed FaceFusion worker and RUNPOD_FACE_ENDPOINT_ID. It is billed per second.</span></span></label>
    <button disabled={!sourceFace || !targetVideo || !consent || isRunning} onClick={handleSubmit}>{isRunning ? 'Processing…' : 'Swap video face'}</button>
    {progress !== null && isRunning && <p className="text-sm">Progress: {Math.round(progress)}%</p>}
    {status && <p className="text-sm">{status}</p>}
    {result?.status === 'done' && <DownloadLink job={result} />}
    {result?.output_path && <p className="text-xs text-gray-500">Saved to: {result.output_path}{result.cost_estimate != null ? ` · est. $${result.cost_estimate.toFixed(4)}` : ''}</p>}
  </section>;
}
