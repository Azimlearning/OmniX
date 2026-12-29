import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToCsvPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to CSV" backHref="/pdf">
      <FileOpSection
        title="PDF to CSV"
        endpoint="/api/pdf/convert-to-csv"
        multiple
        outputHint="Turns each line of the PDF into a row, with columns split where the text is spaced apart."
      />
    </ToolPageShell>
  );
}
