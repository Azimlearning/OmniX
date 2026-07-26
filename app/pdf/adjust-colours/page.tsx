import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AdjustColoursPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Adjust Colour/Contrast" backHref="/pdf">
      <FileOpSection
        title="Adjust Colour/Contrast"
        endpoint="/api/pdf/adjust-colours"
        multiple
        fields={[
          { name: 'brightness', label: 'Brightness (-100 to 100)', type: 'number', defaultValue: '0' },
          { name: 'contrast', label: 'Contrast (0 to 100)', type: 'number', defaultValue: '20' },
        ]}
        outputHint="Applies lightweight PDF blend-mode overlays for brightness and contrast adjustment."
      />
    </ToolPageShell>
  );
}
