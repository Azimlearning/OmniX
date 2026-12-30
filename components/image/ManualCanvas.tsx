'use client';
import { rememberJob } from '@/lib/home/visitor-history';
import { PUBLIC_SITE } from '@/lib/site';
import { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Image as KonvaImage, Text as KonvaText, Transformer, Line, Group } from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';

const CANVAS_DEFAULT = { width: 800, height: 600 };

interface BaseLayer {
  id: string;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string;
  width: number;
  height: number;
  filters: { brightness: number; contrast: number; grayscale: boolean; blurRadius: number };
  maskStrokes: number[][]; // each stroke is a flat [x0,y0,x1,y1,...] array, in layer-local coords
}

interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontSize: number;
  fill: string;
}

type AnyLayer = ImageLayer | TextLayer;

let nextId = 1;
const newId = () => `layer-${nextId++}`;

function ImageLayerNode({
  layer,
  isSelected,
  onSelect,
  onChange,
  registerNodeRef,
  maskMode,
  draggable,
  onMaskStroke,
}: {
  layer: ImageLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (attrs: Partial<ImageLayer>) => void;
  registerNodeRef: (node: Konva.Group | null) => void;
  maskMode: boolean;
  draggable: boolean;
  onMaskStroke: (points: number[]) => void;
}) {
  const [img] = useImage(layer.src, 'anonymous');
  const imgRef = useRef<Konva.Image | null>(null);
  const groupRef = useRef<Konva.Group | null>(null);
  const drawing = useRef<number[] | null>(null);
  const [draft, setDraft] = useState<number[] | null>(null);

  const { brightness, contrast, grayscale, blurRadius } = layer.filters;
  // Cache at export resolution (the canvas saves at 2x), otherwise cached layers come out soft.
  const cacheRatio = Math.min(4, 2 * Math.max(1, Math.abs(layer.scaleX), Math.abs(layer.scaleY)));
  const erased = layer.maskStrokes.length > 0 || draft !== null;

  // Filters are expensive, so the image is only re-cached when they change, not on every eraser move.
  useEffect(() => {
    const node = imgRef.current;
    if (!node || !img) return;
    node.clearCache();
    if (grayscale || brightness !== 0 || contrast !== 0 || blurRadius > 0) node.cache({ pixelRatio: cacheRatio });
    node.getLayer()?.batchDraw();
  }, [img, brightness, contrast, grayscale, blurRadius, cacheRatio, layer.width, layer.height]);

  // The eraser punches holes with "destination-out". Without its own cache the group would share the
  // canvas layer and erase the background and every layer underneath as well. Runs after the effect above.
  useEffect(() => {
    const group = groupRef.current;
    if (!group || !img) return;
    group.clearCache();
    if (erased) group.cache({ x: 0, y: 0, width: layer.width, height: layer.height, pixelRatio: cacheRatio });
    group.getLayer()?.batchDraw();
  }, [img, brightness, contrast, grayscale, blurRadius, cacheRatio, erased, layer.maskStrokes, draft, isSelected, maskMode, layer.width, layer.height]);

  const filterList = [
    grayscale ? Konva.Filters.Grayscale : null,
    brightness !== 0 ? Konva.Filters.Brighten : null,
    contrast !== 0 ? Konva.Filters.Contrast : null,
    blurRadius > 0 ? Konva.Filters.Blur : null,
  ].filter((f): f is typeof Konva.Filters.Blur => f !== null);

  function pointerInImage(): { x: number; y: number } | null {
    const pos = groupRef.current?.getStage()?.getPointerPosition();
    const transform = groupRef.current?.getAbsoluteTransform().copy().invert();
    return pos && transform ? transform.point(pos) : null;
  }

  function finishStroke() {
    const points = drawing.current;
    if (!points) return;
    drawing.current = null;
    setDraft(null);
    // A single click still erases a dot.
    if (points.length >= 2) onMaskStroke(points.length >= 4 ? points : [...points, ...points]);
  }

  // The pointer can be released outside the image or the canvas.
  const finishRef = useRef(finishStroke);
  useEffect(() => {
    finishRef.current = finishStroke;
  });
  useEffect(() => {
    const finish = () => finishRef.current();
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, []);

  const strokes = draft ? [...layer.maskStrokes, draft] : layer.maskStrokes;

  return (
    <Group
      ref={(node) => {
        groupRef.current = node;
        registerNodeRef(node);
      }}
      x={layer.x}
      y={layer.y}
      rotation={layer.rotation}
      scaleX={layer.scaleX}
      scaleY={layer.scaleY}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={() => {
        const node = groupRef.current;
        if (!node) return;
        onChange({
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          scaleX: node.scaleX(),
          scaleY: node.scaleY(),
        });
      }}
      onPointerDown={() => {
        if (!maskMode) return;
        const p = pointerInImage();
        if (!p) return;
        drawing.current = [p.x, p.y];
        setDraft([p.x, p.y, p.x, p.y]);
      }}
      onPointerMove={() => {
        if (!maskMode || !drawing.current) return;
        const p = pointerInImage();
        if (!p) return;
        drawing.current.push(p.x, p.y);
        setDraft([...drawing.current]);
      }}
    >
      <KonvaImage
        ref={(node) => {
          imgRef.current = node;
        }}
        image={img}
        width={layer.width}
        height={layer.height}
        filters={filterList}
        brightness={brightness}
        contrast={contrast}
        blurRadius={blurRadius * cacheRatio}
      />
      {strokes.map((pts, i) => (
        <Line key={i} points={pts} stroke="black" strokeWidth={24} lineCap="round" lineJoin="round" globalCompositeOperation="destination-out" />
      ))}
      {isSelected && !maskMode && (
        <Rect width={layer.width} height={layer.height} stroke="#2563eb" strokeWidth={1} listening={false} />
      )}
    </Group>
  );
}

export default function ManualCanvas() {
  const [layers, setLayers] = useState<AnyLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState(CANVAS_DEFAULT);
  const [maskMode, setMaskMode] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [cropRect, setCropRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [status, setStatus] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const stageRef = useRef<Konva.Stage | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const nodeRefs = useRef<Map<string, Konva.Node>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropStart = useRef<{ x: number; y: number } | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const [room, setRoom] = useState(Infinity);
  // Shown smaller on a narrow screen. Konva corrects the pointer for this, and exports keep full size.
  const shown = Math.min(1, room / (canvasSize.width + 2));

  const selected = layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const node = selectedId ? nodeRefs.current.get(selectedId) : null;
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
    // The transformer is unmounted while erasing or cropping, so re-attach when it comes back.
  }, [selectedId, layers, maskMode, cropMode]);

  useEffect(() => {
    const element = roomRef.current;
    if (!element) return;
    const watcher = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const stop = () => {
      cropStart.current = null;
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  function updateLayer(id: string, attrs: Partial<AnyLayer>) {
    setLayers((ls) => ls.map((l) => (l.id === id ? ({ ...l, ...attrs } as AnyLayer) : l)));
  }

  function addImageLayer(file: File) {
    setStatus('');
    const reader = new FileReader();
    reader.onerror = () => setStatus(`Could not read ${file.name}.`);
    reader.onload = () => {
      const src = reader.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = img.width * scale;
        const h = img.height * scale;
        const layer: ImageLayer = {
          id: newId(),
          type: 'image',
          src,
          x: canvasSize.width / 2 - w / 2,
          y: canvasSize.height / 2 - h / 2,
          width: w,
          height: h,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          filters: { brightness: 0, contrast: 0, grayscale: false, blurRadius: 0 },
          maskStrokes: [],
        };
        setLayers((ls) => [...ls, layer]);
        setSelectedId(layer.id);
      };
      img.onerror = () => setStatus(`${file.name} is not an image this browser can open.`);
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  function addTextLayer() {
    const layer: TextLayer = {
      id: newId(),
      type: 'text',
      text: 'Double-click to edit',
      x: canvasSize.width / 2 - 80,
      y: canvasSize.height / 2 - 12,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      fontSize: 24,
      fill: '#000000',
    };
    setLayers((ls) => [...ls, layer]);
    setSelectedId(layer.id);
  }

  function deleteSelected() {
    if (!selectedId) return;
    setLayers((ls) => ls.filter((l) => l.id !== selectedId));
    setSelectedId(null);
    setMaskMode(false);
  }

  function selectLayer(id: string) {
    setSelectedId(id);
    if (layers.find((l) => l.id === id)?.type !== 'image') setMaskMode(false);
  }

  function toggleCrop() {
    setCropMode((m) => !m);
    setMaskMode(false);
    // Start with the whole canvas so the crop can also be set from the number fields.
    setCropRect(cropMode ? null : { x: 0, y: 0, ...canvasSize });
  }

  function handleCanvasKey(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      setSelectedId(null);
      setMaskMode(false);
      setCropMode(false);
      setCropRect(null);
      return;
    }
    if (!selected) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelected();
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      updateLayer(selected.id, { x: selected.x + move[0], y: selected.y + move[1] });
    }
  }

  // The crop rectangle may be dragged in any direction and past the edges of the canvas.
  function cropArea() {
    if (!cropRect) return null;
    const left = Math.max(0, Math.min(cropRect.x, cropRect.x + cropRect.width));
    const top = Math.max(0, Math.min(cropRect.y, cropRect.y + cropRect.height));
    const right = Math.min(canvasSize.width, Math.max(cropRect.x, cropRect.x + cropRect.width));
    const bottom = Math.min(canvasSize.height, Math.max(cropRect.y, cropRect.y + cropRect.height));
    const width = Math.round(right - left);
    const height = Math.round(bottom - top);
    return width >= 10 && height >= 10 ? { x: left, y: top, width, height } : null;
  }

  function reorderSelected(direction: 'forward' | 'backward') {
    if (!selectedId) return;
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.id === selectedId);
      if (i === -1) return ls;
      const j = direction === 'forward' ? i + 1 : i - 1;
      if (j < 0 || j >= ls.length) return ls;
      const copy = [...ls];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  const onMaskStroke = useCallback(
    (id: string, points: number[]) => {
      setLayers((ls) =>
        ls.map((l) => (l.id === id && l.type === 'image' ? { ...l, maskStrokes: [...l.maskStrokes, points] } : l))
      );
    },
    []
  );

  function applyCrop() {
    const area = cropArea();
    if (!area) {
      setStatus('The crop area must be at least 10 by 10 pixels.');
      return;
    }
    setStatus('');
    setLayers((ls) => ls.map((l) => ({ ...l, x: l.x - area.x, y: l.y - area.y })));
    setCanvasSize({ width: area.width, height: area.height });
    setCropRect(null);
    setCropMode(false);
  }

  // Render the canvas without any editing guides.
  async function exportPng(): Promise<string | null> {
    const stage = stageRef.current;
    if (!stage) return null;
    const previous = selectedId;
    setSelectedId(null);
    setCropMode(false);
    setCropRect(null);
    await new Promise((r) => setTimeout(r, 50)); // let the guides detach before export
    const dataUrl = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
    setSelectedId(previous);
    return dataUrl;
  }

  async function handleDownload() {
    const dataUrl = await exportPng();
    if (!dataUrl) return;
    rememberJob('image', 'save-canvas');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'omnix-canvas.png';
    link.click();
  }

  async function handleSave() {
    setIsSaving(true);
    setStatus('Saving…');
    try {
      const dataUrl = await exportPng();
      if (!dataUrl) {
        setStatus('The canvas is not ready yet.');
        return;
      }
      const res = await fetch('/api/image/save-canvas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl.split(',')[1] }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const reason =
          res.status === 413
            ? 'The canvas is too large for the server.'
            : data?.job?.error ?? data?.error ?? `The server answered with status ${res.status}.`;
        setStatus(`Save failed: ${reason} You can still download the PNG.`);
        return;
      }
      setStatus(`Saved to ${data.job.output_path}`);
    } catch (err) {
      setStatus(`Save failed: ${err instanceof Error ? err.message : String(err)}. You can still download the PNG.`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Layers</h2>
      <p className="text-xs text-gray-500">
        Layers, crop, resize and rotate, filters, an eraser and text. {PUBLIC_SITE ? 'Everything stays in your browser' : 'Everything stays in your browser until you save'}, and no AI is used.
      </p>

      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          className="px-3 py-1 rounded border text-sm bg-white"
          onClick={() => fileInputRef.current?.click()}
        >
          Add Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) addImageLayer(f);
            e.target.value = '';
          }}
        />
        <button type="button" className="px-3 py-1 rounded border text-sm bg-white" data-tour="canvas-text" onClick={addTextLayer}>
          Add Text
        </button>
        <button
          type="button"
          className="px-3 py-1 rounded border text-sm bg-white disabled:opacity-40"
          onClick={deleteSelected}
          disabled={!selectedId}
        >
          Delete Selected
        </button>
        <button
          type="button"
          className="px-3 py-1 rounded border text-sm bg-white disabled:opacity-40"
          onClick={() => reorderSelected('forward')}
          disabled={!selectedId}
        >
          Bring Forward
        </button>
        <button
          type="button"
          className="px-3 py-1 rounded border text-sm bg-white disabled:opacity-40"
          onClick={() => reorderSelected('backward')}
          disabled={!selectedId}
        >
          Send Backward
        </button>
        <button
          type="button"
          className={`px-3 py-1 rounded border text-sm ${cropMode ? 'bg-blue-600 text-white' : 'bg-white'}`}
          onClick={toggleCrop}
          aria-pressed={cropMode}
        >
          {cropMode ? 'Cropping: drag a rectangle, then apply' : 'Crop'}
        </button>
        {cropMode && cropRect && (
          <button type="button" className="px-3 py-1 rounded border text-sm bg-green-600 text-white" onClick={applyCrop}>
            Apply Crop
          </button>
        )}
        <button
          type="button"
          className={`px-3 py-1 rounded border text-sm disabled:opacity-40 ${maskMode ? 'bg-blue-600 text-white' : 'bg-white'}`}
          onClick={() => {
            setMaskMode((m) => !m);
            setCropMode(false);
            setCropRect(null);
          }}
          aria-pressed={maskMode}
          disabled={!selected || selected.type !== 'image'}
        >
          {maskMode ? 'Erasing… drag on the image' : 'Eraser (mask)'}
        </button>
        {!PUBLIC_SITE && <button
          type="button"
          className="px-3 py-1 rounded bg-blue-600 text-white text-sm disabled:opacity-50"
          data-tour="canvas-save"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Saving…' : 'Save'}
        </button>}
        <button type="button" className="px-3 py-1 rounded border text-sm bg-white" data-tour="canvas-download" onClick={handleDownload}>
          Download PNG
        </button>
      </div>

      {cropMode && cropRect && (
        <fieldset className="flex flex-wrap gap-4 border rounded p-3 text-sm">
          <legend>Crop area in pixels</legend>
          {(['x', 'y', 'width', 'height'] as const).map((key) => (
            <label key={key} className="flex items-center gap-2 capitalize">
              {key}
              <input
                type="number"
                className="border p-1 w-20"
                value={Math.round(cropRect[key])}
                onChange={(e) => setCropRect({ ...cropRect, [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </fieldset>
      )}

      {layers.length === 0 ? (
        <p className="text-sm text-gray-500">The canvas is empty. Add an image or some text to start.</p>
      ) : (
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Layers, bottom first">
          {layers.map((layer, i) => (
            <li key={layer.id}>
              <button
                type="button"
                className={`px-2 py-1 rounded border ${layer.id === selectedId ? 'bg-blue-600 text-white' : 'bg-white'}`}
                aria-pressed={layer.id === selectedId}
                onClick={() => selectLayer(layer.id)}
              >
                {i + 1}. {layer.type === 'image' ? 'Image' : `Text: ${layer.text.slice(0, 20)}`}
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div className="flex flex-wrap gap-4 items-center text-sm">
          <label className="flex items-center gap-2">
            Scale %
            <input
              type="number"
              className="border p-1 w-20"
              min={5}
              value={Math.round(selected.scaleX * 100)}
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                if (next > 0 && selected.scaleX !== 0) {
                  updateLayer(selected.id, { scaleX: next, scaleY: selected.scaleY * (next / selected.scaleX) });
                }
              }}
            />
          </label>
          <label className="flex items-center gap-2">
            Rotation
            <input
              type="number"
              className="border p-1 w-20"
              value={Math.round(selected.rotation)}
              onChange={(e) => updateLayer(selected.id, { rotation: Number(e.target.value) })}
            />
          </label>
        </div>
      )}

      {selected?.type === 'image' && (
        <div className="flex flex-wrap gap-4 items-center border rounded p-3 text-sm">
          <label className="flex items-center gap-2">
            Brightness
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={selected.filters.brightness}
              onChange={(e) =>
                updateLayer(selected.id, { filters: { ...selected.filters, brightness: Number(e.target.value) } })
              }
            />
          </label>
          <label className="flex items-center gap-2">
            Contrast
            <input
              type="range"
              min={-100}
              max={100}
              step={5}
              value={selected.filters.contrast}
              onChange={(e) =>
                updateLayer(selected.id, { filters: { ...selected.filters, contrast: Number(e.target.value) } })
              }
            />
          </label>
          <label className="flex items-center gap-2">
            Blur
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={selected.filters.blurRadius}
              onChange={(e) =>
                updateLayer(selected.id, { filters: { ...selected.filters, blurRadius: Number(e.target.value) } })
              }
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selected.filters.grayscale}
              onChange={(e) =>
                updateLayer(selected.id, { filters: { ...selected.filters, grayscale: e.target.checked } })
              }
            />
            Grayscale
          </label>
        </div>
      )}

      {selected?.type === 'text' && (
        <div className="flex flex-wrap gap-4 items-center border rounded p-3 text-sm">
          <input
            className="border p-1"
            aria-label="Text"
            value={selected.text}
            onChange={(e) => updateLayer(selected.id, { text: e.target.value })}
          />
          <label className="flex items-center gap-2">
            Size
            <input
              type="number"
              className="border p-1 w-16"
              value={selected.fontSize}
              onChange={(e) => updateLayer(selected.id, { fontSize: Number(e.target.value) })}
            />
          </label>
          <label className="flex items-center gap-2">
            Color
            <input
              type="color"
              value={selected.fill}
              onChange={(e) => updateLayer(selected.id, { fill: e.target.value })}
            />
          </label>
        </div>
      )}

      <div ref={roomRef}>
      <div
        data-tour="canvas-stage"
        className="border overflow-hidden"
        style={{ width: canvasSize.width * shown + 2, height: canvasSize.height * shown + 2 }}
        tabIndex={0}
        role="group"
        aria-label="Canvas. Arrow keys move the selected layer, Delete removes it, Escape deselects."
        // Konva cancels the browser's default on pointer down, so focus the canvas by hand.
        onPointerDown={(e) => e.currentTarget.focus({ preventScroll: true })}
        onKeyDown={handleCanvasKey}
      >
        <Stage
          ref={stageRef}
          style={{ transform: `scale(${shown})`, transformOrigin: '0 0' }}
          width={canvasSize.width}
          height={canvasSize.height}
          onPointerDown={(e) => {
            if (e.target === e.target.getStage()) {
              setSelectedId(null);
              setMaskMode(false);
            }
            if (!cropMode) return;
            const pos = e.target.getStage()?.getPointerPosition();
            if (!pos) return;
            cropStart.current = pos;
            setCropRect({ x: pos.x, y: pos.y, width: 0, height: 0 });
          }}
          onPointerMove={(e) => {
            const start = cropStart.current;
            if (!cropMode || !start) return;
            const pos = e.target.getStage()?.getPointerPosition();
            if (pos) setCropRect({ x: start.x, y: start.y, width: pos.x - start.x, height: pos.y - start.y });
          }}
        >
          <Layer>
            <Rect width={canvasSize.width} height={canvasSize.height} fill="#ffffff" listening={false} />
            {layers.map((layer) =>
              layer.type === 'image' ? (
                <ImageLayerNode
                  key={layer.id}
                  layer={layer}
                  isSelected={layer.id === selectedId}
                  onSelect={() => selectLayer(layer.id)}
                  onChange={(attrs) => updateLayer(layer.id, attrs)}
                  registerNodeRef={(node) => {
                    if (node) nodeRefs.current.set(layer.id, node);
                    else nodeRefs.current.delete(layer.id);
                  }}
                  maskMode={maskMode && layer.id === selectedId}
                  draggable={!cropMode && !(maskMode && layer.id === selectedId)}
                  onMaskStroke={(points) => onMaskStroke(layer.id, points)}
                />
              ) : (
                <KonvaText
                  key={layer.id}
                  ref={(node) => {
                    if (node) nodeRefs.current.set(layer.id, node);
                    else nodeRefs.current.delete(layer.id);
                  }}
                  x={layer.x}
                  y={layer.y}
                  text={layer.text}
                  fontSize={layer.fontSize}
                  fill={layer.fill}
                  rotation={layer.rotation}
                  scaleX={layer.scaleX}
                  scaleY={layer.scaleY}
                  draggable={!cropMode}
                  onClick={() => selectLayer(layer.id)}
                  onTap={() => selectLayer(layer.id)}
                  onDblClick={() => {
                    const next = window.prompt('Edit text', layer.text);
                    if (next !== null) updateLayer(layer.id, { text: next });
                  }}
                  onDragEnd={(e) => updateLayer(layer.id, { x: e.target.x(), y: e.target.y() })}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    updateLayer(layer.id, {
                      x: node.x(),
                      y: node.y(),
                      rotation: node.rotation(),
                      scaleX: node.scaleX(),
                      scaleY: node.scaleY(),
                    });
                  }}
                />
              )
            )}
            {!maskMode && !cropMode && <Transformer ref={trRef} />}
            {cropMode && cropRect && (
              <Rect
                x={cropRect.x}
                y={cropRect.y}
                width={cropRect.width}
                height={cropRect.height}
                stroke="#16a34a"
                dash={[4, 4]}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      </div>
      </div>
      <p className="text-sm break-words" role="status">{status}</p>
    </section>
  );
}
