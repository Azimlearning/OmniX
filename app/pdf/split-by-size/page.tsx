import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function SplitBySizePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Split by Size" backHref="/pdf">
      <FileOpSection
        title="Split by Size"
        endpoint="/api/pdf/split-by-size"
        multiple
        fields={[
          { name: 'maxMegabytes', label: 'Largest size for each part (MB)', type: 'number', defaultValue: '5', min: 0.01, max: 100, step: 'any' },
        ]}
        outputHint="Cuts a PDF into parts that fit an upload or email limit."
      />
    </ToolPageShell>
  );
}
