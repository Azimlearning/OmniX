import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function UnlockPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Unlock PDF" backHref="/pdf">
      <FileOpSection
        title="Unlock PDF"
        endpoint="/api/pdf/unlock"
        multiple
        fields={[{ name: 'password', label: 'Current password', type: 'password' }]}
        outputHint="Select more than one PDF to unlock them all with the same password (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
