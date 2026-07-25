import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToPowerPointPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to PowerPoint" backHref="/pdf">
      <FileOpSection
        title="PDF to PowerPoint"
        endpoint="/api/pdf/convert-to-powerpoint"
        outputHint="Output is a .pptx file. LibreOffice-backed — larger files may take a while."
      />
    </ToolPageShell>
  );
}
