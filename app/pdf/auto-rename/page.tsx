import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AutoRenamePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Rename PDF" backHref="/pdf"><FileOpSection title="Auto Rename PDF" endpoint="/api/pdf/auto-rename" multiple outputHint="Renames each PDF from its title metadata or first visible line of text. Multiple PDFs return a .zip." /></ToolPageShell>;
}
