'use client';

// Real-time browser AR (P4 Stage A, PRD §5.4): webcam → MediaPipe FaceLandmarker → canvas overlay.
// Entirely client-side — the video frame is never sent anywhere, only processed in-browser via WASM.
// This file touches `navigator`/`window` at import time (getUserMedia, canvas), so the page that
// renders it must dynamically import with `ssr: false` (same guard P2's Konva canvas uses).
import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

type Filter = 'mesh' | 'dots' | 'none';
// MediaPipe's `Connection` type ({start,end} landmark index pairs, e.g. FACE_LANDMARKS_TESSELATION)
// isn't exported from the package — declared locally to match its structural shape.
type LandmarkConnection = { start: number; end: number };

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

function drawConnections(
  ctx: CanvasRenderingContext2D,
  landmarks: { x: number; y: number }[],
  connections: LandmarkConnection[],
  width: number,
  height: number,
  color: string
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const { start, end } of connections) {
    const a = landmarks[start];
    const b = landmarks[end];
    if (!a || !b) continue;
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
  }
  ctx.stroke();
}

export default function ARStage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Bumped by every stop, so a start still waiting on the camera or model knows it was cancelled.
  const sessionRef = useRef(0);

  const [starting, setStarting] = useState(false);
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState<Filter>('mesh');
  const [status, setStatus] = useState('Camera off.');
  const [faceCount, setFaceCount] = useState(0);

  // Keep the render loop reading the latest filter without re-creating the loop on every toggle.
  const filterRef = useRef<Filter>(filter);
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  function stop() {
    sessionRef.current += 1;
    setStarting(false);
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    setRunning(false);
    setFaceCount(0);
    setStatus('Camera off.');
  }

  // Stop the camera (and the WASM task) on unmount/navigation — never leave the camera light on.
  useEffect(() => stop, []);

  async function start() {
    const session = ++sessionRef.current;
    const cancelled = () => session !== sessionRef.current;
    setStarting(true);
    setStatus('Requesting camera…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (cancelled()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      if (cancelled()) return;

      setStatus('Loading face model…');
      const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      if (cancelled()) {
        landmarker.close();
        return;
      }
      landmarkerRef.current = landmarker;

      const canvas = canvasRef.current!;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d')!;

      setStatus('Running.');
      setStarting(false);
      setRunning(true);

      const loop = () => {
        const lm = landmarkerRef.current;
        if (!lm || !streamRef.current) return;
        let result;
        try {
          result = lm.detectForVideo(video, performance.now());
        } catch (err) {
          stop();
          setStatus(`Face tracking stopped: ${err instanceof Error ? err.message : String(err)}`);
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setFaceCount(result.faceLandmarks.length);

        if (filterRef.current !== 'none') {
          for (const face of result.faceLandmarks) {
            if (filterRef.current === 'mesh') {
              drawConnections(ctx, face, FaceLandmarker.FACE_LANDMARKS_TESSELATION, canvas.width, canvas.height, 'rgba(80,200,255,0.5)');
              drawConnections(ctx, face, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, canvas.width, canvas.height, '#50c8ff');
              drawConnections(ctx, face, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, canvas.width, canvas.height, '#ffd24c');
              drawConnections(ctx, face, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, canvas.width, canvas.height, '#ffd24c');
              drawConnections(ctx, face, FaceLandmarker.FACE_LANDMARKS_LIPS, canvas.width, canvas.height, '#ff6b81');
            } else if (filterRef.current === 'dots') {
              ctx.fillStyle = '#39ff88';
              for (const p of face) {
                ctx.beginPath();
                ctx.arc(p.x * canvas.width, p.y * canvas.height, 1.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      if (cancelled()) return;
      // stop() resets the status line, so the error goes in after it.
      stop();
      setStatus(`Camera or model error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500">
        Your camera feed stays on this machine — frames are processed entirely in the browser (WASM)
        and nothing is uploaded.
      </p>
      <div className="relative inline-block bg-black rounded overflow-hidden" style={{ width: 640, height: 480 }}>
        <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      </div>
      <div className="flex items-center gap-3">
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
          onClick={running ? stop : start}
          disabled={starting}
        >
          {running ? 'Stop camera' : 'Start camera'}
        </button>
        <label className="text-sm flex items-center gap-2">
          Filter:
          <select
            className="border rounded px-2 py-1"
            value={filter}
            onChange={(e) => setFilter(e.target.value as Filter)}
          >
            <option value="mesh">Face mesh</option>
            <option value="dots">Landmark dots</option>
            <option value="none">None</option>
          </select>
        </label>
        <span className="text-sm text-gray-600">{status}</span>
        {running && <span className="text-xs text-gray-500">faces detected: {faceCount}</span>}
      </div>
    </div>
  );
}
