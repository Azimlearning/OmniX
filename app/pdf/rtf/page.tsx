import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToRtfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to RTF" backHref="/pdf">
      <FileOpSection
        title="PDF to RTF"
        endpoint="/api/pdf/convert-to-rtf"
        multiple
        outputHint="Exports visible PDF text as a portable .rtf document. Select more than one PDF for a .zip of .rtf files."
      />
    </ToolPageShell>
  );
}
