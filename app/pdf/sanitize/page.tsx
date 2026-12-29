import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function SanitizePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Sanitize PDF" backHref="/pdf">
      <FileOpSection
        title="Sanitize PDF"
        endpoint="/api/pdf/sanitize"
        multiple
        outputHint="Removes hidden details before you share a PDF: author, comments, scripts, attached files and automatic actions."
      />
    </ToolPageShell>
  );
}
