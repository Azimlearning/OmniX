import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function DesaturatePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Desaturate PDF" backHref="/pdf"><FileOpSection title="Desaturate PDF" endpoint="/api/pdf/desaturate" multiple fields={[{ name: 'strength', label: 'Strength (0 to 100)', type: 'number', defaultValue: '60' }]} outputHint="Applies a soft grayscale-style PDF overlay without rasterizing pages." /></ToolPageShell>;
}
