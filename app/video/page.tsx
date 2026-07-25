import { ToolGallery } from '@/components/tools/ToolGallery';
import { VIDEO_TOOLS } from '@/lib/tools/video';

export default function VideoEditorPage() {
  return (
    <ToolGallery
      module="video"
      title="Video Editor"
      description="Choose one video function to open a focused workspace. Processing and AI cost information stays attached to the action."
      tools={VIDEO_TOOLS}
    />
  );
}
