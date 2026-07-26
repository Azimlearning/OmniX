import { OverlayPdfSection } from '@/components/pdf/OverlayPdfSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function OverlayPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Overlay PDF" backHref="/pdf"><OverlayPdfSection /></ToolPageShell>;
}
