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
        outputHint="Boas extracts readable text from .docx, .xlsx, .pptx, .rtf, or .txt and renders it as a PDF. Select more than one file for a .zip."
      />
    </ToolPageShell>
  );
}
