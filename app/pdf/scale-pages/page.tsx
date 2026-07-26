import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ScalePagesPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Scale Pages" backHref="/pdf"><FileOpSection title="Scale Pages" endpoint="/api/pdf/scale-pages" fields={[{ name: 'percent', label: 'Content scale (%)', type: 'number', defaultValue: '100' }]} outputHint="Scale content on every page while retaining the original page size." /></ToolPageShell>;
}
