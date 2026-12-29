import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AutoRotatePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Rotate" backHref="/pdf">
      <FileOpSection
        title="Auto Rotate"
        endpoint="/api/pdf/auto-rotate"
        multiple
        fields={[
          { name: 'target', label: 'Turn pages to', type: 'select', options: [{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }] },
        ]}
        outputHint="Turns every page that does not match the direction you choose. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
