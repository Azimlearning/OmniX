import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function RemoveAnnotationsPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Annotations" backHref="/pdf"><FileOpSection title="Remove Annotations" endpoint="/api/pdf/remove-annotations" outputHint="Create a clean PDF with annotations removed." /></ToolPageShell>;
}
