import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function UnlockPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Unlock PDF" backHref="/pdf">
      <FileOpSection
        title="Unlock PDF"
        endpoint="/api/pdf/unlock"
        multiple
        fields={[
          { name: 'password', label: 'Current password', type: 'password', required: false, hint: 'Leave empty if the PDF opens without one but blocks printing or copying.' },
        ]}
        outputHint="Removes the password from a PDF you can already open."
      />
    </ToolPageShell>
  );
}
