import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AddTextPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Add Text" backHref="/pdf"><FileOpSection title="Add Text" endpoint="/api/pdf/add-text" fields={[{ name: 'text', label: 'Text to add' }, { name: 'x', label: 'X position (points)', type: 'number', defaultValue: '36', required: false }, { name: 'y', label: 'Y position (points)', type: 'number', defaultValue: '36', required: false }, { name: 'size', label: 'Text size (points)', type: 'number', defaultValue: '12', required: false }]} outputHint="Adds horizontal text to every page. Coordinates are measured from the bottom-left." /></ToolPageShell>;
}
