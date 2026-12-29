import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function VerifySignaturePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Verify Signature" backHref="/pdf">
      <FileOpSection
        title="Verify Signature"
        endpoint="/api/pdf/verify-signature"
        multiple
        outputHint="Tells you who signed a PDF and whether it changed since. It does not check that the signer’s certificate comes from a trusted authority."
      />
    </ToolPageShell>
  );
}
