import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RemovePagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Pages" backHref="/pdf">
      <FileOpSection
        title="Remove Pages"
        endpoint="/api/pdf/remove-pages"
        multiple
        fields={[
          { name: 'pages', label: 'Pages to remove', placeholder: '1,3-5' },
        ]}
        outputHint="Makes a new PDF without the pages you choose."
      />
    </ToolPageShell>
  );
}
