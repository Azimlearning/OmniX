import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OcrPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="OCR Scan" backHref="/pdf">
      <FileOpSection
        title="OCR Scan"
        endpoint="/api/pdf/ocr"
        multiple
        outputHint="Makes a scanned PDF searchable, so you can select and copy its text. English only, and a few seconds for each page."
      />
    </ToolPageShell>
  );
}
