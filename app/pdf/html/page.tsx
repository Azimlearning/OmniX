import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function HtmlToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="HTML to PDF" backHref="/pdf">
      <FileOpSection
        title="Convert from HTML"
        endpoint="/api/pdf/convert-from-html"
        accept=".html,.zip"
        outputHint="Upload an .html file, or a .zip bundling HTML + CSS/images."
      />
    </ToolPageShell>
  );
}
