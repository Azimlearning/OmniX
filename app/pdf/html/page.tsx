import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function HtmlToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="HTML to PDF" backHref="/pdf">
      <FileOpSection
        title="HTML to PDF"
        endpoint="/api/pdf/convert-from-html"
        accept=".html,.htm,.zip"
        multiple
        outputHint="Turns the headings, text, lists and tables of a web page into a clean PDF. It does not copy the page’s design or pictures."
      />
    </ToolPageShell>
  );
}
