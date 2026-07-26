import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToCsvPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to CSV" backHref="/pdf">
      <FileOpSection
        title="PDF to CSV"
        endpoint="/api/pdf/convert-to-csv"
        multiple
        outputHint="Extracts visible text into CSV rows. Select more than one PDF for a .zip of .csv files."
      />
    </ToolPageShell>
  );
}
