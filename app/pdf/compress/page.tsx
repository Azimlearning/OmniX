import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function CompressPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Compress PDF" backHref="/pdf">
      <FileOpSection
        title="Compress"
        endpoint="/api/pdf/compress"
        multiple
        fields={[{ name: 'optimizeLevel', label: 'Optimize level (1-9)', type: 'number', defaultValue: '5' }]}
        outputHint="Select more than one PDF to compress them all with the same settings (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
