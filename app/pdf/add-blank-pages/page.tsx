import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AddBlankPagesPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Add Blank Pages" backHref="/pdf"><FileOpSection title="Add Blank Pages" endpoint="/api/pdf/add-blank-pages" fields={[{ name: 'count', label: 'Number of blank pages', type: 'number', defaultValue: '1' }, { name: 'afterPage', label: 'Insert after page (optional)', type: 'number', placeholder: 'Leave empty to append', required: false }]} outputHint="Insert one or more blank pages while keeping the original document intact." /></ToolPageShell>;
}
