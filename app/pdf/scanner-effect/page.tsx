import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ScannerEffectPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Scanner Effect" backHref="/pdf">
      <FileOpSection
        title="Scanner Effect"
        endpoint="/api/pdf/scanner-effect"
        multiple
        fields={[
          { name: 'intensity', label: 'Strength (0 to 100)', type: 'number', defaultValue: '30', min: 0, max: 100 },
        ]}
        outputHint="Makes a clean PDF look like it was printed and scanned."
      />
    </ToolPageShell>
  );
}
