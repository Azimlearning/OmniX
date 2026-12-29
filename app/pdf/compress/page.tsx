import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function CompressPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Compress PDF" backHref="/pdf">
      <FileOpSection
        title="Compress PDF"
        endpoint="/api/pdf/compress"
        multiple
        fields={[
          { name: 'optimizeLevel', label: 'Level', type: 'select', defaultValue: '5', options: [{ value: '2', label: 'Light: best quality' }, { value: '5', label: 'Balanced' }, { value: '7', label: 'Strong' }, { value: '9', label: 'Smallest file: pictures lose detail' }] },
        ]}
        outputHint="Shrinks the pictures inside a PDF. Text stays sharp, and if a file cannot be made smaller you get the original back."
      />
    </ToolPageShell>
  );
}
