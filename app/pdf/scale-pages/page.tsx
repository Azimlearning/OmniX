import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ScalePagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Scale Pages" backHref="/pdf">
      <FileOpSection
        title="Scale Pages"
        endpoint="/api/pdf/scale-pages"
        multiple
        fields={[
          { name: 'percent', label: 'Size (%)', type: 'number', defaultValue: '90', min: 10, max: 200 },
        ]}
        outputHint="Makes the content of every page larger or smaller, and keeps the paper size."
      />
    </ToolPageShell>
  );
}
