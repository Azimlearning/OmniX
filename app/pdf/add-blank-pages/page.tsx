import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AddBlankPagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Add Blank Pages" backHref="/pdf">
      <FileOpSection
        title="Add Blank Pages"
        endpoint="/api/pdf/add-blank-pages"
        multiple
        fields={[
          { name: 'count', label: 'Number of blank pages', type: 'number', defaultValue: '1', min: 1, max: 100 },
          { name: 'afterPage', label: 'After page', type: 'number', placeholder: 'Leave empty to add at the end', required: false, min: 0, hint: 'Use 0 to add them at the start.' },
        ]}
        outputHint="Adds empty pages the same size as the page before them."
      />
    </ToolPageShell>
  );
}
