import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToMarkdownPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Markdown" backHref="/pdf">
      <FileOpSection
        title="PDF to Markdown"
        endpoint="/api/pdf/convert-to-markdown"
        multiple
        outputHint="Keeps headings, paragraphs and lists. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
