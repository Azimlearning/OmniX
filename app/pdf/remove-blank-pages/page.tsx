import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RemoveBlankPagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Blank Pages" backHref="/pdf">
      <FileOpSection
        title="Remove Blank Pages"
        endpoint="/api/pdf/remove-blank-pages"
        multiple
        outputHint="Finds pages with nothing on them, including blank scans, and removes them."
      />
    </ToolPageShell>
  );
}
