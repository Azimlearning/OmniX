import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AutoSplitPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Split" backHref="/pdf">
      <FileOpSection
        title="Auto Split"
        endpoint="/api/pdf/auto-split"
        multiple
        outputHint="Scanned a stack with blank sheets between documents? This makes a PDF of each one and drops the blanks."
      />
    </ToolPageShell>
  );
}
