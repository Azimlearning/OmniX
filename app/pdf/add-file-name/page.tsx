import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function AddFileNamePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Add File Name" backHref="/pdf">
      <FileOpSection
        title="Add File Name"
        endpoint="/api/pdf/add-file-name"
        multiple
        outputHint="Prints each file’s name at the bottom of its pages. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
