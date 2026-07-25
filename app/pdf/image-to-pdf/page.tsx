import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ImageToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="JPG to PDF" backHref="/pdf">
      <FileOpSection
        title="JPG to PDF"
        endpoint="/api/pdf/image-to-pdf"
        fileFieldName="files"
        accept="image/*"
        multiple
        reorderable
        outputHint="Select one or more images; drag them into the order they should appear as pages."
      />
    </ToolPageShell>
  );
}
