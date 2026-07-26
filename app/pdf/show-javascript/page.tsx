import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ShowJavaScriptPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Show JavaScript" backHref="/pdf"><FileOpSection title="Show JavaScript" endpoint="/api/pdf/show-javascript" outputHint="Exports a text report of visible JavaScript actions embedded in the PDF." /></ToolPageShell>;
}
