import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AutoRenamePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Rename PDF" backHref="/pdf">
      <FileOpSection
        title="Auto Rename PDF"
        endpoint="/api/pdf/auto-rename"
        multiple
        outputHint="Names each PDF after its title, or the largest heading on its first page. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
