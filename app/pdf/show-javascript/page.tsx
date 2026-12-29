import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ShowJavaScriptPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Show JavaScript" backHref="/pdf">
      <FileOpSection
        title="Show JavaScript"
        endpoint="/api/pdf/show-javascript"
        multiple
        outputHint="Lists any code hidden inside a PDF, so you can check a file you do not trust. Nothing is run."
      />
    </ToolPageShell>
  );
}
