import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { EditSection } from '@/components/image/EditSection';

export default function EditImagePage() {
  return (
    <ToolPageShell module="image" moduleLabel="Image" title="Edit Image" backHref="/image">
      <EditSection />
    </ToolPageShell>
  );
}
