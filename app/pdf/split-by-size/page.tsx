import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function SplitBySizePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Split by Size" backHref="/pdf">
      <FileOpSection
        title="Split by Size"
        endpoint="/api/pdf/split-by-size"
        fields={[{ name: 'maxMegabytes', label: 'Maximum part size (MB)', type: 'number', defaultValue: '5' }]}
        outputHint="Output is a .zip of PDFs split into sequential page chunks near the requested size."
      />
    </ToolPageShell>
  );
}
