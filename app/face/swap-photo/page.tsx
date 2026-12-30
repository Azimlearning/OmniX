import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FaceSwapSection } from '@/components/face/FaceSwapSection';

export default function FaceSwapPhotoPage() {
  return (
    <ToolPageShell paid module="face" moduleLabel="Face" title="Face Swap Photo" backHref="/face">
      <FaceSwapSection />
    </ToolPageShell>
  );
}
