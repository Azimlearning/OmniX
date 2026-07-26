import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ExtractPagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Extract Pages" backHref="/pdf">
      <FileOpSection
        title="Extract Pages"
        endpoint="/api/pdf/extract-pages"
        fields={[{ name: 'pages', label: 'Pages to extract', placeholder: '1,3-5' }]}
        outputHint="Create a new PDF containing the selected pages."
      />
    </ToolPageShell>
  );
}
