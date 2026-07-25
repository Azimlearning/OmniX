import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { ReorderPagesSection } from '@/components/pdf/ReorderPagesSection';

export default function ReorderPagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Reorder Pages" backHref="/pdf">
      <ReorderPagesSection />
    </ToolPageShell>
  );
}
