import { ToolGallery } from '@/components/tools/ToolGallery';
import { PDF_TOOLS } from '@/lib/tools/pdf';

export default function PdfManagerPage() {
  return (
    <ToolGallery
      module="pdf"
      title="The Matcha Bar — PDF Manager"
      description="Every PDF operation is a product on the counter. Pick one to open its order ticket — OmniX makes it clear before anything leaves your device."
      tools={PDF_TOOLS}
    />
  );
}
