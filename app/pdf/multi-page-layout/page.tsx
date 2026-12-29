import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function MultiPageLayoutPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Multi-page Layout" backHref="/pdf">
      <FileOpSection
        title="Multi-page Layout"
        endpoint="/api/pdf/multi-page-layout"
        multiple
        fields={[
          { name: 'columns', label: 'Pages across', type: 'number', defaultValue: '2', min: 1, max: 16 },
          { name: 'rows', label: 'Pages down', type: 'number', defaultValue: '2', min: 1, max: 16 },
        ]}
        outputHint="Fits several pages on each sheet, to save paper."
      />
    </ToolPageShell>
  );
}
