import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function MarkdownToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Markdown to PDF" backHref="/pdf">
      <FileOpSection
        title="Convert from Markdown"
        endpoint="/api/pdf/convert-from-markdown"
        accept=".md,.zip"
        multiple
        outputHint="Upload a .md file, or a .zip bundling Markdown + images. Select more than one to get a .zip of PDFs back."
      />
    </ToolPageShell>
  );
}
