import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToWordPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Word" backHref="/pdf">
      <FileOpSection
        title="PDF to Word"
        endpoint="/api/pdf/convert-to-word"
        multiple
        fields={[
          { name: 'ocr', label: 'This is a scan', type: 'checkbox', hint: 'Reads the text from the page images first. English only, and a few seconds for each page.' },
        ]}
        outputHint="Makes a Word file with editable headings, paragraphs and tables. Pictures are left out."
      />
    </ToolPageShell>
  );
}
