import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToRtfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to RTF" backHref="/pdf">
      <FileOpSection
        title="PDF to RTF"
        endpoint="/api/pdf/convert-to-rtf"
        multiple
        outputHint="Saves the text as a .rtf file that almost any word processor can open."
      />
    </ToolPageShell>
  );
}
