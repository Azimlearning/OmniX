import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function MergePdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Merge PDF" backHref="/pdf">
      <FileOpSection
        title="Merge PDFs"
        endpoint="/api/pdf/merge"
        fileFieldName="files"
        multiple
        minFiles={2}
        reorderable
        directDownload
        directBlobUpload
        outputHint="Files upload privately before merging; each PDF can be up to 50 MB. Drag to set the merge order."
      />
    </ToolPageShell>
  );
}
