import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function SanitizePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Sanitize PDF" backHref="/pdf"><FileOpSection title="Sanitize PDF" endpoint="/api/pdf/sanitize" multiple outputHint="Removes document metadata, annotations, JavaScript name trees, open actions, and page additional-actions." /></ToolPageShell>;
}
