import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function CropPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Crop PDF" backHref="/pdf">
      <FileOpSection
        title="Crop PDF"
        endpoint="/api/pdf/crop"
        outputHint="Auto-detects and trims whitespace margins on every page."
      />
    </ToolPageShell>
  );
}
