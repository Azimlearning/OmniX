import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AddTextPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Add Text" backHref="/pdf">
      <FileOpSection
        title="Add Text"
        endpoint="/api/pdf/add-text"
        multiple
        fields={[
          { name: 'text', label: 'Text to add' },
          { name: 'x', label: 'From the left', type: 'number', defaultValue: '36', required: false, min: 0 },
          { name: 'y', label: 'From the bottom', type: 'number', defaultValue: '36', required: false, min: 0 },
          { name: 'size', label: 'Text size', type: 'number', defaultValue: '12', required: false, min: 4, max: 200 },
        ]}
        outputHint="Adds a line of text to every page. Positions are in points, 72 to an inch."
      />
    </ToolPageShell>
  );
}
