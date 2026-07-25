import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RedactPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Redact PDF" backHref="/pdf">
      <FileOpSection
        title="Redact"
        endpoint="/api/pdf/redact"
        fields={[{ name: 'listOfText', label: 'Terms to redact (comma-separated)', placeholder: 'confidential,secret' }]}
      />
    </ToolPageShell>
  );
}
