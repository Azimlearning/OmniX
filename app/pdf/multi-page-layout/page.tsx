import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function MultiPageLayoutPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Multi-page Layout" backHref="/pdf"><FileOpSection title="Multi-page Layout" endpoint="/api/pdf/multi-page-layout" fields={[{ name: 'columns', label: 'Columns', type: 'number', defaultValue: '2' }, { name: 'rows', label: 'Rows', type: 'number', defaultValue: '2' }]} outputHint="Place multiple source pages on every output sheet." /></ToolPageShell>;
}
