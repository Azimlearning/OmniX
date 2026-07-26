import { AddImageSection } from '@/components/pdf/AddImageSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AddImagePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Add Image" backHref="/pdf"><AddImageSection /></ToolPageShell>;
}
