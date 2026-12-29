import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RepairPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Repair PDF" backHref="/pdf">
      <FileOpSection
        title="Repair PDF"
        endpoint="/api/pdf/repair"
        multiple
        outputHint="Rebuilds a PDF that will not open properly. Badly damaged pages may be saved as images."
      />
    </ToolPageShell>
  );
}
