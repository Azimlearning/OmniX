'use client';

import dynamic from 'next/dynamic';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

// Konva touches `window`/`canvas` at import time, so it can't render on the server — load it client-only.
const ManualCanvas = dynamic(() => import('@/components/image/ManualCanvas'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading canvas…</p>,
});

export default function LayerCanvasPage() {
  return (
    <ToolPageShell module="image" moduleLabel="Image" title="Layer Canvas" backHref="/image">
      <ManualCanvas />
    </ToolPageShell>
  );
}
