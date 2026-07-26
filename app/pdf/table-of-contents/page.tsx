import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function TableOfContentsPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Table of Contents" backHref="/pdf"><FileOpSection title="Table of Contents" endpoint="/api/pdf/table-of-contents" multiple outputHint="Exports a Markdown table of contents using the first visible text found on each page." /></ToolPageShell>;
}
