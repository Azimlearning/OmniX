import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function DuplicatePagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Duplicate Pages" backHref="/pdf">
      <FileOpSection
        title="Duplicate Pages"
        endpoint="/api/pdf/duplicate-pages"
        multiple
        fields={[
          { name: 'pages', label: 'Pages to duplicate', placeholder: '1,3-5' },
        ]}
        outputHint="Puts a copy of each chosen page right after the original."
      />
    </ToolPageShell>
  );
}
