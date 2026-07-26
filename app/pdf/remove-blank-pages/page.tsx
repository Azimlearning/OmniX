import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function RemoveBlankPagesPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Remove Blank Pages" backHref="/pdf"><FileOpSection title="Remove Blank Pages" endpoint="/api/pdf/remove-blank-pages" multiple outputHint="Removes pages where Boas finds no extractable text. Image-only blank detection is not part of this pass." /></ToolPageShell>;
}
