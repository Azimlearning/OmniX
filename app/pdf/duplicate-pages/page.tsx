import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function DuplicatePagesPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Duplicate Pages" backHref="/pdf">
      <FileOpSection title="Duplicate Pages" endpoint="/api/pdf/duplicate-pages" fields={[{ name: 'pages', label: 'Pages to duplicate', placeholder: '1,3-5' }]} outputHint="Duplicate each selected page immediately after its original." />
    </ToolPageShell>
  );
}
