import { ToolGallery } from '@/components/tools/ToolGallery';
import { FACE_TOOLS } from '@/lib/tools/face';

export default function FacePage() {
  return (
    <ToolGallery
      module="face"
      title="Face / AR"
      description="Choose a focused workspace. AR stays in your browser; face swaps are consent-gated and use a cloud provider."
      tools={FACE_TOOLS}
    />
  );
}
