import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function SplitPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Split PDF" backHref="/pdf">
      <FileOpSection
        title="Split"
        endpoint="/api/pdf/split"
        fields={[{ name: 'pageNumbers', label: 'Split after pages (e.g. 1,3,5-10)', placeholder: '1,3,5-10' }]}
        outputHint="Output is a .zip of the split files."
      />
    </ToolPageShell>
  );
}
