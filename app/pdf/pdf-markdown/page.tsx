import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToMarkdownPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Markdown" backHref="/pdf">
      <FileOpSection
        title="PDF to Markdown"
        endpoint="/api/pdf/convert-to-markdown"
        multiple
        directBlobUpload
        blobInputPrefix="pdf/convert-inputs/"
        blobResponse="job"
        outputHint="Output is a .md file (a .zip of .md files if you select more than one PDF)."
      />
    </ToolPageShell>
  );
}
