import { FileOpSection } from '@/components/pdf/FileOpSection';
import { ToolPageShell } from '@/components/tools/ToolPageShell';

export default function PermissionsPage() {
  return <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF Permissions" backHref="/pdf"><FileOpSection title="PDF Permissions" endpoint="/api/pdf/permissions" multiple outputHint="Exports a report of encryption markers, security handlers, permission flags, and security revisions." /></ToolPageShell>;
}
