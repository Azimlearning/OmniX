import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OfficeToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Office to PDF" backHref="/pdf">
      <FileOpSection
        title="Office to PDF"
        endpoint="/api/pdf/office-to-pdf"
        accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.txt"
        multiple
        outputHint="Converts Word, Excel, PowerPoint, or other office documents to PDF via LibreOffice (a .zip of PDFs if you select more than one file)."
      />
    </ToolPageShell>
  );
}
