import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { GenerateSection } from '@/components/video/GenerateSection';

export default function GenerateVideoPage() {
  return (
    <ToolPageShell paid module="video" moduleLabel="Video" title="Generate Video" backHref="/video">
      <GenerateSection />
    </ToolPageShell>
  );
}
