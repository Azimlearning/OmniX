import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { SplitPdfWorkbench } from '@/components/pdf/SplitPdfWorkbench';

export default function SplitPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Split PDF" backHref="/pdf">
      <SplitPdfWorkbench />
    </ToolPageShell>
  );
}
