import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AutoSplitPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Split" backHref="/pdf"><FileOpSection title="Auto Split" endpoint="/api/pdf/auto-split" outputHint="Splits a batch PDF into a ZIP of PDFs, using blank text-free pages as separators." /></ToolPageShell>;
}
