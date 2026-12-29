import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function TableOfContentsPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Table of Contents" backHref="/pdf">
      <FileOpSection
        title="Table of Contents"
        endpoint="/api/pdf/table-of-contents"
        multiple
        outputHint="Lists the headings and their page numbers in a Markdown file."
      />
    </ToolPageShell>
  );
}
