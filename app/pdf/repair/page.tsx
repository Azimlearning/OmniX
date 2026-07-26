import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RepairPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Repair PDF" backHref="/pdf">
      <FileOpSection
        title="Repair PDF"
        endpoint="/api/pdf/repair"
        multiple
        outputHint="Select more than one PDF to repair them all in one pass (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
