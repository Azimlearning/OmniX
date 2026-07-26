import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RotatePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Rotate PDF" backHref="/pdf">
      <FileOpSection
        title="Rotate"
        endpoint="/api/pdf/rotate"
        multiple
        fields={[{ name: 'angle', label: 'Angle', type: 'number', defaultValue: '90' }]}
        outputHint="Select more than one PDF to rotate them all by the same angle (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
