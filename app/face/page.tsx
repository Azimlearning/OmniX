import { ToolGallery } from '@/components/tools/ToolGallery';
import { FACE_TOOLS } from '@/lib/tools/face';

export default function FacePage() {
  return (
    <ToolGallery
      module="face"
      title="Face tools"
      description="Try live filters, which stay in your browser. Face swaps are sent to an AI service and always ask for permission first."
      tools={FACE_TOOLS}
    />
  );
}
