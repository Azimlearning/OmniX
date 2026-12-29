import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AdjustColoursPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Adjust Colour/Contrast" backHref="/pdf">
      <FileOpSection
        title="Adjust Colour/Contrast"
        endpoint="/api/pdf/adjust-colours"
        multiple
        fields={[
          { name: 'brightness', label: 'Brightness (-100 to 100)', type: 'number', defaultValue: '0', min: -100, max: 100 },
          { name: 'contrast', label: 'Contrast (0 to 100)', type: 'number', defaultValue: '20', min: 0, max: 100 },
        ]}
        outputHint="Makes a faded or dark document easier to read. White paper stays white when you add contrast."
      />
    </ToolPageShell>
  );
}
