import { ToolGallery } from '@/components/tools/ToolGallery';
import { IMAGE_TOOLS } from '@/lib/tools/image';

export default function ImageEditorPage() {
  return (
    <ToolGallery
      module="image"
      title="Image tools"
      description="Edit pictures in layers for free, or describe what you want and let AI make it."
      tools={IMAGE_TOOLS}
    />
  );
}
