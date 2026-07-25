import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { SignSection } from '@/components/pdf/SignSection';

export default function SignPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Sign PDF" backHref="/pdf">
      <SignSection />
    </ToolPageShell>
  );
}
