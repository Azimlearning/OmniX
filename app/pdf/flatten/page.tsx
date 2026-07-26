import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function FlattenPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Flatten PDF" backHref="/pdf"><FileOpSection title="Flatten PDF" endpoint="/api/pdf/flatten" outputHint="Turns fillable form fields and appearances into regular page content." /></ToolPageShell>;
}
