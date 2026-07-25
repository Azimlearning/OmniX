import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FaceSwapVideoSection } from '@/components/face/FaceSwapVideoSection';

export default function FaceSwapVideoPage() {
  return (
    <ToolPageShell module="face" moduleLabel="Face" title="Face Swap Video" backHref="/face">
      <FaceSwapVideoSection />
    </ToolPageShell>
  );
}
