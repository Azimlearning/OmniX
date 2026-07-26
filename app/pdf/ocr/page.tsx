import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function OcrPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="OCR Scan" backHref="/pdf">
      <FileOpSection
        title="OCR (add searchable text layer)"
        endpoint="/api/pdf/ocr"
        multiple
        outputHint="Select more than one PDF to OCR them all in one pass (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
