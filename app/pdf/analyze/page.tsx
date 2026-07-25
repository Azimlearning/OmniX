import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { AnalyzeSection } from '@/components/pdf/AnalyzeSection';

export default function AnalyzePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Ask Claude" backHref="/pdf">
      <AnalyzeSection />
    </ToolPageShell>
  );
}
