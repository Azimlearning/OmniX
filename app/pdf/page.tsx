import { ToolGallery } from '@/components/tools/ToolGallery';
import { PDF_TOOLS } from '@/lib/tools/pdf';

export default function PdfManagerPage() {
  return (
    <ToolGallery
      module="pdf"
      title="PDF Manager"
      description="Choose one tool to open a focused workspace. OmniX makes it clear before an operation leaves your device."
      tools={PDF_TOOLS}
    />
  );
}
