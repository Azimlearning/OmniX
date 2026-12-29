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
          { name: 'ocr', label: 'This is a scan', type: 'checkbox', hint: 'Reads the text from the page images first. English only, and a few seconds for each page.' },
        ]}
        outputHint="Makes one slide for each page, with text you can edit. Pictures are left out."
      />
    </ToolPageShell>
  );
}
