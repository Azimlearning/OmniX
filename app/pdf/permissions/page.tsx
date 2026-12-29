import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PermissionsPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF Permissions" backHref="/pdf">
      <FileOpSection
        title="PDF Permissions"
        endpoint="/api/pdf/permissions"
        multiple
        outputHint="Tells you whether a PDF is locked, and whether it allows printing, copying and editing."
      />
    </ToolPageShell>
  );
}
