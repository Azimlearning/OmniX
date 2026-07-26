import { ToolGallery } from '@/components/tools/ToolGallery';
import { VIDEO_TOOLS } from '@/lib/tools/video';

export default function VideoEditorPage() {
  return (
    <ToolGallery
      module="video"
      title="The Steam Press — Video Editor"
      description="Motion, pressed to order. Pick one function to open a focused workspace — processing and AI cost information stays attached to the action."
      tools={VIDEO_TOOLS}
    />
  );
}
