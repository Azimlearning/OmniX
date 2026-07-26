import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ExtractImagesPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Extract Images" backHref="/pdf"><FileOpSection title="Extract Images" endpoint="/api/pdf/extract-images" multiple outputHint="Extracts embedded JPEG image streams into a .zip. Full raster image extraction is still being expanded." /></ToolPageShell>;
}
