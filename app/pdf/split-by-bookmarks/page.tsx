import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function SplitByBookmarksPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Split by Bookmarks" backHref="/pdf">
      <FileOpSection
        title="Split by Bookmarks"
        endpoint="/api/pdf/split-by-bookmarks"
        multiple
        outputHint="Makes a PDF for each chapter, using the document’s own bookmarks."
      />
    </ToolPageShell>
  );
}
