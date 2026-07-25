import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OcrPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="OCR Scan" backHref="/pdf">
      <FileOpSection title="OCR (add searchable text layer)" endpoint="/api/pdf/ocr" />
    </ToolPageShell>
  );
}
