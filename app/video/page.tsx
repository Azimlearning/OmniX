import { ToolGallery } from '@/components/tools/ToolGallery';
import { VIDEO_TOOLS } from '@/lib/tools/video';

export default function VideoEditorPage() {
  return (
    <ToolGallery
      module="video"
      title="Video tools"
      description="Cut, join, convert and caption clips, or open the full editor. The AI tools show a price first."
      tools={VIDEO_TOOLS}
    />
  );
}
