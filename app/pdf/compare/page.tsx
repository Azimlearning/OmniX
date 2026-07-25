'use client';

import dynamic from 'next/dynamic';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

// pdfjs-dist touches `window`/canvas/worker loading at import time — client-only, same guard as
// P2's Konva canvas and P4's ARStage.
const ComparePdfSection = dynamic(() => import('@/components/pdf/ComparePdf'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading PDF viewer…</p>,
});

export default function ComparePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Compare PDF" backHref="/pdf">
      <ComparePdfSection />
    </ToolPageShell>
  );
}
