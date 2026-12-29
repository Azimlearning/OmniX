import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RemoveImagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Images" backHref="/pdf">
      <FileOpSection
        title="Remove Images"
        endpoint="/api/pdf/remove-images"
        multiple
        outputHint="Takes every picture out and keeps the text, for lighter files and cheaper printing."
      />
    </ToolPageShell>
  );
}
