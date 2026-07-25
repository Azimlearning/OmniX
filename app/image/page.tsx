import { ToolGallery } from '@/components/tools/ToolGallery';
import { IMAGE_TOOLS } from '@/lib/tools/image';

export default function ImageEditorPage() {
  return (
    <ToolGallery
      module="image"
      title="Image Editor"
      description="Choose a focused image workspace. OmniX labels whether your image stays local or is sent to an AI provider."
      tools={IMAGE_TOOLS}
    />
  );
}
