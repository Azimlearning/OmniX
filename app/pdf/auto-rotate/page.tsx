import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function AutoRotatePage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="Auto Rotate" backHref="/pdf"><FileOpSection title="Auto Rotate" endpoint="/api/pdf/auto-rotate" multiple fields={[{ name: 'target', label: 'Target orientation', defaultValue: 'portrait' }]} outputHint="Rotates pages whose dimensions do not match the target orientation. Use portrait or landscape." /></ToolPageShell>;
}
