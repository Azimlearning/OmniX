import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function MarkdownToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Markdown to PDF" backHref="/pdf">
      <FileOpSection
        title="Markdown to PDF"
        endpoint="/api/pdf/convert-from-markdown"
        accept=".md,.markdown,.zip"
        multiple
        outputHint="Turns a Markdown file into a clean PDF. Pictures are left out."
      />
    </ToolPageShell>
  );
}
