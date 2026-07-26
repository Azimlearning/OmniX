import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToPowerPointPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to PowerPoint" backHref="/pdf">
      <FileOpSection
        title="PDF to PowerPoint"
        endpoint="/api/pdf/convert-to-powerpoint"
        multiple
        fields={[
          {
            name: 'ocr',
            label: 'Run OCR first',
            type: 'checkbox',
            hint: 'for scanned/image-only PDFs; Boas OCR support is being added',
          },
        ]}
        outputHint="Output is a .pptx file (a .zip of .pptx files if you select more than one PDF). Boas-PDF extracts document text into an editable slide."
      />
    </ToolPageShell>
  );
}
