import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function MergePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Merge PDF" backHref="/pdf">
      <FileOpSection
        title="Merge PDF"
        endpoint="/api/pdf/merge"
        multiple
        minFiles={2}
        reorderable
        fields={[
          { name: 'outputName', label: 'Name for the new file', placeholder: 'merged', required: false },
          { name: 'bookmarks', label: 'Add a bookmark for each file', type: 'checkbox', hint: 'Bookmarks already in the files are kept underneath.' },
        ]}
        outputHint="Joins PDFs into one, in the order shown. Drag to change it."
      />
    </ToolPageShell>
  );
}
