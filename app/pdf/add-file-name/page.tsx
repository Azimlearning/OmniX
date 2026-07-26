import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AddFileNamePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Add File Name" backHref="/pdf"><FileOpSection title="Add File Name" endpoint="/api/pdf/add-file-name" multiple outputHint="Stamp each original filename at the bottom of every page." /></ToolPageShell>;
}
