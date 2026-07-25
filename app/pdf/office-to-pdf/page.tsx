import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OfficeToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Office to PDF" backHref="/pdf">
      <FileOpSection
        title="Office to PDF"
        endpoint="/api/pdf/office-to-pdf"
        accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.txt"
        outputHint="Converts Word, Excel, PowerPoint, or other office documents to PDF via LibreOffice."
      />
    </ToolPageShell>
  );
}
