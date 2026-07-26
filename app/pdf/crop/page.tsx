import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function CropPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Crop PDF" backHref="/pdf">
      <FileOpSection
        title="Crop PDF"
        endpoint="/api/pdf/crop"
        multiple
        outputHint="Auto-detects and trims whitespace margins on every page. Select more than one PDF for a .zip back."
      />
    </ToolPageShell>
  );
}
