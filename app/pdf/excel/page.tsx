import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToExcelPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Excel" backHref="/pdf">
      <FileOpSection
        title="PDF to Excel"
        endpoint="/api/pdf/convert-to-excel"
        multiple
        fields={[
          { name: 'pageNumbers', label: 'Pages', defaultValue: 'all', hint: 'Type all, or pages such as 1,3-5.' },
        ]}
        outputHint="Makes one sheet for each page, with text placed in rows and columns. Best with tables."
      />
    </ToolPageShell>
  );
}
