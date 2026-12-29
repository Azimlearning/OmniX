import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OfficeToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Office to PDF" backHref="/pdf">
      <FileOpSection
        title="Office to PDF"
        endpoint="/api/pdf/office-to-pdf"
        accept=".docx,.xlsx,.pptx,.rtf,.txt"
        multiple
        outputHint="Turns the text, headings and tables of a document into a clean PDF. It does not copy the original design or pictures."
      />
    </ToolPageShell>
  );
}
