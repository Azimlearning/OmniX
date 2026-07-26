import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToImagePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Image" backHref="/pdf">
      <FileOpSection
        title="Convert to Image"
        endpoint="/api/pdf/convert-to-image"
        multiple
        outputHint="Output is a .png file (a .zip of .png files if you select more than one PDF)."
      />
    </ToolPageShell>
  );
}
