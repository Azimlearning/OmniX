import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function RemovePagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Pages" backHref="/pdf">
      <FileOpSection
        title="Remove Pages"
        endpoint="/api/pdf/remove-pages"
        fields={[{ name: 'pages', label: 'Pages to remove', placeholder: '1,3-5' }]}
        outputHint="Create a PDF without the selected pages."
      />
    </ToolPageShell>
  );
}
