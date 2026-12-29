import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ProtectPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Protect PDF" backHref="/pdf">
      <FileOpSection
        title="Protect PDF"
        endpoint="/api/pdf/protect"
        multiple
        fields={[
          { name: 'password', label: 'Password', type: 'password' },
        ]}
        outputHint="Nobody can open the PDF without this password. Keep it safe: it cannot be recovered."
      />
    </ToolPageShell>
  );
}
