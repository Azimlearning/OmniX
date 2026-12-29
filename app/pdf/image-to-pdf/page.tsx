import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ImageToPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="JPG to PDF" backHref="/pdf">
      <FileOpSection
        title="JPG to PDF"
        endpoint="/api/pdf/image-to-pdf"
        accept="image/*"
        multiple
        reorderable
        outputHint="Puts each image on its own page. Works with JPG, PNG, WebP, GIF, TIFF and AVIF."
      />
    </ToolPageShell>
  );
}
