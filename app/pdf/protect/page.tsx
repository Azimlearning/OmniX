import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ProtectPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Protect PDF" backHref="/pdf">
      <FileOpSection
        title="Protect PDF"
        endpoint="/api/pdf/protect"
        multiple
        fields={[{ name: 'password', label: 'Password', type: 'password', placeholder: 'Choose a password' }]}
        outputHint="Select more than one PDF to protect them all with the same password (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
