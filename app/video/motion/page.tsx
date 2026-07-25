import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { MotionForgeSection } from '@/components/video/MotionForgeSection';

export default function MotionForgePage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="MotionForge" backHref="/video">
      <MotionForgeSection />
    </ToolPageShell>
  );
}
