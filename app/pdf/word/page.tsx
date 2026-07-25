import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToWordPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Word" backHref="/pdf">
      <FileOpSection title="Convert to Word" endpoint="/api/pdf/convert-to-word" outputHint="Output is a .docx file." />
    </ToolPageShell>
  );
}
