import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function UnlockPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Unlock PDF" backHref="/pdf">
      <FileOpSection
        title="Unlock PDF"
        endpoint="/api/pdf/unlock"
        fields={[{ name: 'password', label: 'Current password', type: 'password' }]}
      />
    </ToolPageShell>
  );
}
