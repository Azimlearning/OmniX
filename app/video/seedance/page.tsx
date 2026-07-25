import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { SeedanceSection } from '@/components/video/SeedanceSection';

export default function SeedanceDirectorPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Seedance Director" backHref="/video">
      <SeedanceSection />
    </ToolPageShell>
  );
}
