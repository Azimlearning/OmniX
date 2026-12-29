import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RotatePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Rotate PDF" backHref="/pdf">
      <FileOpSection
        title="Rotate PDF"
        endpoint="/api/pdf/rotate"
        multiple
        fields={[
          { name: 'angle', label: 'Turn', type: 'select', options: [{ value: '90', label: 'Right (90°)' }, { value: '270', label: 'Left (90°)' }, { value: '180', label: 'Upside down (180°)' }] },
        ]}
        outputHint="Turns every page. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
