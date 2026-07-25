import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToImagePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Image" backHref="/pdf">
      <FileOpSection title="Convert to Image" endpoint="/api/pdf/convert-to-image" outputHint="Output is a .png file." />
    </ToolPageShell>
  );
}
