import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ExtractImagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Extract Images" backHref="/pdf">
      <FileOpSection
        title="Extract Images"
        endpoint="/api/pdf/extract-images"
        multiple
        outputHint="Saves every picture inside a PDF as its own file."
      />
    </ToolPageShell>
  );
}
