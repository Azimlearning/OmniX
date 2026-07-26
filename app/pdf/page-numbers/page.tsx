import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PageNumbersPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Page Numbers" backHref="/pdf">
      <FileOpSection
        title="Page Numbers"
        endpoint="/api/pdf/page-numbers"
        multiple
        outputHint="Select more than one PDF to number them all the same way (returned as a .zip)."
        fields={[
          { name: 'position', label: 'Position (1=top-left … 9=bottom-right)', type: 'number', defaultValue: '8' },
          { name: 'startingNumber', label: 'Starting number', type: 'number', defaultValue: '1' },
        ]}
      />
    </ToolPageShell>
  );
}
