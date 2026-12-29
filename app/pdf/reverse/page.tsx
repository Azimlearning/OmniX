import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ReversePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Reverse Pages" backHref="/pdf">
      <FileOpSection
        title="Reverse Pages"
        endpoint="/api/pdf/reverse"
        multiple
        outputHint="Puts the last page first. Handy for stacks scanned back to front."
      />
    </ToolPageShell>
  );
}
