import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function VerifySignaturePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Verify Signature" backHref="/pdf"><FileOpSection title="Verify Signature" endpoint="/api/pdf/verify-signature" multiple outputHint="Exports a signature-structure report. Boas inspects signature fields, ByteRange, and SubFilter markers, but does not perform certificate-chain validation yet." /></ToolPageShell>;
}
