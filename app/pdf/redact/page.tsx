import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RedactPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Redact PDF" backHref="/pdf">
      <FileOpSection
        title="Redact"
        endpoint="/api/pdf/redact"
        multiple
        fields={[{ name: 'listOfText', label: 'Terms to redact (comma-separated)', placeholder: 'confidential,secret' }]}
        outputHint="Select more than one PDF to redact the same terms across all of them (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
