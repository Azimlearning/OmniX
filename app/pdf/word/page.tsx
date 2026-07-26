import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToWordPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Word" backHref="/pdf">
      <FileOpSection
        title="Convert to Word"
        endpoint="/api/pdf/convert-to-word"
        multiple
        fields={[
          {
            name: 'ocr',
            label: 'Run OCR first',
            type: 'checkbox',
            hint: 'for scanned/image-only PDFs — adds a text layer before converting',
          },
        ]}
        outputHint="Output is a .docx file (a .zip of .docx files if you select more than one PDF)."
      />
    </ToolPageShell>
  );
}
