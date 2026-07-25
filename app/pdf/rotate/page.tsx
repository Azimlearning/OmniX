import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RotatePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Rotate PDF" backHref="/pdf">
      <FileOpSection
        title="Rotate"
        endpoint="/api/pdf/rotate"
        fields={[{ name: 'angle', label: 'Angle', type: 'number', defaultValue: '90' }]}
      />
    </ToolPageShell>
  );
}
