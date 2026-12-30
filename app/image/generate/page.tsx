import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { GenerateSection } from '@/components/image/GenerateSection';

export default function GenerateImagePage() {
  return (
    <ToolPageShell paid module="image" moduleLabel="Image" title="Generate Image" backHref="/image">
      <GenerateSection />
    </ToolPageShell>
  );
}
