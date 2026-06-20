'use client';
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
  onMaskStroke,
}: {
  layer: ImageLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (attrs: Partial<ImageLayer>) => void;
  registerNodeRef: (node: Konva.Group | null) => void;
  maskMode: boolean;
  onMaskStroke: (points: number[]) => void;
}) {
  const [img] = useImage(layer.src, 'anonymous');
  const imgRef = useRef<Konva.Image | null>(null);
  const groupRef = useRef<Konva.Group | null>(null);
  const drawing = useRef<number[] | null>(null);

  useEffect(() => {
    const node = imgRef.current;
    if (!node || !img) return;
    node.cache();
    node.getLayer()?.batchDraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, layer.filters.brightness, layer.filters.contrast, layer.filters.grayscale, layer.filters.blurRadius]);

  const filterList = [
    layer.filters.grayscale ? Konva.Filters.Grayscale : null,
    layer.filters.brightness !== 0 ? Konva.Filters.Brighten : null,
    layer.filters.contrast !== 0 ? Konva.Filters.Contrast : null,
    layer.filters.blurRadius > 0 ? Konva.Filters.Blur : null,
  ].filter((f): f is typeof Konva.Filters.Blur => f !== null);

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
      draggable={!maskMode}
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
      onMouseDown={(e) => {
        if (!maskMode) return;
        const pos = e.target.getStage()?.getRelativePointerPosition();
        const local = imgRef.current?.getAbsoluteTransform().copy().invert();
        const p = local && pos ? local.point(pos) : pos;
        drawing.current = p ? [p.x, p.y] : [];
      }}
      onMouseMove={(e) => {
        if (!maskMode || !drawing.current) return;
        const pos = e.target.getStage()?.getRelativePointerPosition();
        const local = imgRef.current?.getAbsoluteTransform().copy().invert();
        const p = local && pos ? local.point(pos) : pos;
        if (p) drawing.current.push(p.x, p.y);
        imgRef.current?.getLayer()?.batchDraw();
      }}
      onMouseUp={() => {
        if (!maskMode || !drawing.current) return;
        if (drawing.current.length >= 4) onMaskStroke(drawing.current);
        drawing.current = null;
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
        brightness={layer.filters.brightness}
        contrast={layer.filters.contrast}
        blurRadius={layer.filters.blurRadius}
      />
      {layer.maskStrokes.map((pts, i) => (
        <Line key={i} points={pts} stroke="black" strokeWidth={24} lineCap="round" lineJoin="round" globalCompositeOperation="destination-out" />
      ))}
      {isSelected && <Rect width={layer.width} height={layer.height} stroke="#2563eb" strokeWidth={1} listening={false} />}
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
  }, [selectedId, layers]);

  function updateLayer(id: string, attrs: Partial<AnyLayer>) {
    setLayers((ls) => ls.map((l) => (l.id === id ? ({ ...l, ...attrs } as AnyLayer) : l)));
  }

  function addImageLayer(file: File) {
    const reader = new FileReader();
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
    if (!cropRect) return;
    const { x, y, width, height } = cropRect;
    setLayers((ls) => ls.map((l) => ({ ...l, x: l.x - x, y: l.y - y })));
    setCanvasSize({ width: Math.round(width), height: Math.round(height) });
    setCropRect(null);
    setCropMode(false);
  }

  async function handleSave() {
    const stage = stageRef.current;
    if (!stage) return;
    setIsSaving(true);
    setStatus('Saving…');
    try {
      setSelectedId(null);
      await new Promise((r) => setTimeout(r, 50)); // let the transformer detach before export
      const dataUrl = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
      const res = await fetch('/api/image/save-canvas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl.split(',')[1] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus(`Saved to ${data.job.output_path}`);
    } catch (err) {
      setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Manual Editor</h2>
      <p className="text-xs text-gray-500">
        Layers, crop, resize/rotate (drag handles), filters, an eraser mask, and text — all in the browser, no AI call.
      </p>

      <div className="flex flex-wrap gap-2 items-center">
        <label className="px-3 py-1 rounded border text-sm bg-white cursor-pointer">
          Add Image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) addImageLayer(f);
              e.target.value = '';
            }}
          />
        </label>
        <button type="button" className="px-3 py-1 rounded border text-sm bg-white" onClick={addTextLayer}>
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
          onClick={() => {
            setCropMode((m) => !m);
            setMaskMode(false);
            setCropRect(null);
          }}
        >
          {cropMode ? 'Cropping… drag a rect, then Apply' : 'Crop'}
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
          }}
          disabled={!selected || selected.type !== 'image'}
        >
          {maskMode ? 'Erasing… drag on the image' : 'Eraser (mask)'}
        </button>
        <button
          type="button"
          className="px-3 py-1 rounded bg-blue-600 text-white text-sm disabled:opacity-50"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      </div>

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

      <div className="border inline-block">
        <Stage
          ref={stageRef}
          width={canvasSize.width}
          height={canvasSize.height}
          onMouseDown={(e) => {
            if (e.target === e.target.getStage()) setSelectedId(null);
            if (!cropMode) return;
            const pos = e.target.getStage()?.getPointerPosition();
            if (pos) setCropRect({ x: pos.x, y: pos.y, width: 0, height: 0 });
          }}
          onMouseMove={(e) => {
            if (!cropMode || !cropRect) return;
            const pos = e.target.getStage()?.getPointerPosition();
            if (pos) setCropRect((r) => (r ? { ...r, width: pos.x - r.x, height: pos.y - r.y } : r));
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
                  onSelect={() => setSelectedId(layer.id)}
                  onChange={(attrs) => updateLayer(layer.id, attrs)}
                  registerNodeRef={(node) => {
                    if (node) nodeRefs.current.set(layer.id, node);
                    else nodeRefs.current.delete(layer.id);
                  }}
                  maskMode={maskMode && layer.id === selectedId}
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
                  draggable
                  onClick={() => setSelectedId(layer.id)}
                  onTap={() => setSelectedId(layer.id)}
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
            {!maskMode && <Transformer ref={trRef} />}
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
      <p className="text-sm">{status}</p>
    </section>
  );
}
