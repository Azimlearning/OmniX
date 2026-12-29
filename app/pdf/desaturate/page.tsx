import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function DesaturatePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Desaturate PDF" backHref="/pdf">
      <FileOpSection
        title="Desaturate PDF"
        endpoint="/api/pdf/desaturate"
        multiple
        fields={[
          { name: 'strength', label: 'Strength (0 to 100)', type: 'number', defaultValue: '100', min: 0, max: 100 },
        ]}
        outputHint="Drains the colour from every page. 100 is fully black and white."
      />
    </ToolPageShell>
  );
}
