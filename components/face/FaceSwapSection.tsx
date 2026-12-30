'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { readJson, type JobRow } from '@/lib/video/poll-client';

export function FaceSwapSection() {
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
      const data = await readJson(res);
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
        Puts the face from one photo onto another. Both photos are sent to fal.ai. Fake pictures of real
        people can do real harm, so please read the note below first.
      </p>

      <div>
        <p className="field-label">Source face (the face to use)</p>
        <Dropzone label="Select photo" hint="or drop it here" accept="image/*" disabled={isRunning} onFilesSelected={(files) => setSourceFace(files[0] ?? null)}>
          {sourceFace && <p className="text-xs text-gray-500">Selected: {sourceFace.name}</p>}
        </Dropzone>
      </div>
      <div>
        <p className="field-label">Target image (the photo to put it into)</p>
        <Dropzone label="Select photo" hint="or drop it here" accept="image/*" disabled={isRunning} onFilesSelected={(files) => setTargetImage(files[0] ?? null)}>
          {targetImage && <p className="text-xs text-gray-500">Selected: {targetImage.name}</p>}
        </Dropzone>
      </div>

      <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm" data-tour="face-consent">
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>
            I confirm I have the right to use these images, and understand this will generate a
            synthetic (AI-altered) image of a person&rsquo;s face. I will not use this to impersonate,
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
          Add a visible &ldquo;AI-GENERATED&rdquo; label to the picture and its file details (recommended).
        </span>
      </label>

      <button onClick={handleSubmit} disabled={!canSubmit}>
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
        <a className="underline text-sm block" href={`data:image/png;base64,${resultBase64}`} download="face-swap.png">
          Download result
        </a>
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
