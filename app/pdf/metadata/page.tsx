import { MetadataSection } from '@/components/pdf/MetadataSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function MetadataPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Change Metadata" backHref="/pdf"><MetadataSection /></ToolPageShell>;
}
