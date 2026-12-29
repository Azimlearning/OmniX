import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function FlattenPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Flatten PDF" backHref="/pdf">
      <FileOpSection
        title="Flatten PDF"
        endpoint="/api/pdf/flatten"
        multiple
        outputHint="Turns form answers into ordinary page content, so they cannot be edited."
      />
    </ToolPageShell>
  );
}
