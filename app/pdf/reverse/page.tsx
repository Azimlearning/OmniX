import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ReversePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Reverse Pages" backHref="/pdf">
      <FileOpSection title="Reverse Pages" endpoint="/api/pdf/reverse" outputHint="Reverse the order of every page in a PDF." />
    </ToolPageShell>
  );
}
