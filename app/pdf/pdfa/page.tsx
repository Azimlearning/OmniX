import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToPdfAPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF for Archiving" backHref="/pdf">
      <FileOpSection
        title="PDF for Archiving"
        endpoint="/api/pdf/convert-to-pdfa"
        multiple
        outputHint="Removes scripts and links to outside files, and labels the PDF for long-term storage. It is not a certified PDF/A: if an office asks for one, check the file with a validator such as veraPDF."
      />
    </ToolPageShell>
  );
}
