import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PageNumbersPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Page Numbers" backHref="/pdf">
      <FileOpSection
        title="Page Numbers"
        endpoint="/api/pdf/page-numbers"
        multiple
        fields={[
          { name: 'position', label: 'Position', type: 'select', defaultValue: '8', options: [{ value: '1', label: 'Top left' }, { value: '2', label: 'Top middle' }, { value: '3', label: 'Top right' }, { value: '7', label: 'Bottom left' }, { value: '8', label: 'Bottom middle' }, { value: '9', label: 'Bottom right' }] },
          { name: 'startingNumber', label: 'First number', type: 'number', defaultValue: '1', min: 0 },
        ]}
        outputHint="Adds a number to every page. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
