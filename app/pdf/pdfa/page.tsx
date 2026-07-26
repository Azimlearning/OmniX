import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToPdfAPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to PDF/A" backHref="/pdf">
      <FileOpSection
        title="PDF to PDF/A"
        endpoint="/api/pdf/convert-to-pdfa"
        multiple
        outputHint="Converts to PDF/A, a format designed for long-term archiving. Select more than one PDF for a .zip back."
      />
    </ToolPageShell>
  );
}
