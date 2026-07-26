import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToExcelPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Excel" backHref="/pdf">
      <FileOpSection
        title="PDF to Excel"
        endpoint="/api/pdf/convert-to-excel"
        multiple
        fields={[{ name: 'pageNumbers', label: 'Pages (e.g. "all" or "1,3-5")', defaultValue: 'all' }]}
        outputHint="Extracts tabular data only (one sheet per detected table) — not a full-fidelity converter. A PDF with no tables produces a near-empty workbook. Select more than one PDF for a .zip of .xlsx files."
      />
    </ToolPageShell>
  );
}
