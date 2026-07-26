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
        outputHint="Boas covers visible matching text with redaction blocks and sanitizes metadata/actions. Select more than one PDF for a .zip."
      />
    </ToolPageShell>
  );
}
