import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function ExtractPagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Extract Pages" backHref="/pdf">
      <FileOpSection
        title="Extract Pages"
        endpoint="/api/pdf/extract-pages"
        multiple
        fields={[
          { name: 'pages', label: 'Pages to keep', placeholder: '1,3-5' },
        ]}
        outputHint="Makes a new PDF from only the pages you choose."
      />
    </ToolPageShell>
  );
}
