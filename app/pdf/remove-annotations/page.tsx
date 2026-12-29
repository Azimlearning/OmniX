import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RemoveAnnotationsPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Annotations" backHref="/pdf">
      <FileOpSection
        title="Remove Annotations"
        endpoint="/api/pdf/remove-annotations"
        multiple
        outputHint="Removes comments, highlights, notes and links."
      />
    </ToolPageShell>
  );
}
