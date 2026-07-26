import { ToolGallery } from '@/components/tools/ToolGallery';
import { FACE_TOOLS } from '@/lib/tools/face';

export default function FacePage() {
  return (
    <ToolGallery
      module="face"
      title="The Mask Counter — Face / AR"
      description="Identity work, under house rules. AR stays in your browser; every face swap is consent-gated, watermarked, and uses a cloud provider."
      tools={FACE_TOOLS}
    />
  );
}
