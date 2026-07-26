import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function ScannerEffectPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Scanner Effect" backHref="/pdf"><FileOpSection title="Scanner Effect" endpoint="/api/pdf/scanner-effect" multiple fields={[{ name: 'intensity', label: 'Effect intensity (0 to 100)', type: 'number', defaultValue: '30' }]} outputHint="Adds subtle paper tint and scan-line texture to each page." /></ToolPageShell>;
}
