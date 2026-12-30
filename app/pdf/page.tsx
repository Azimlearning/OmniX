import { PUBLIC_SITE } from '@/lib/site';
import { ToolGallery } from '@/components/tools/ToolGallery';
import { PDF_TOOLS } from '@/lib/tools/pdf';

export default function PdfManagerPage() {
  return (
    <ToolGallery
      module="pdf"
      title="PDF tools"
      description={`Pick a tool, add a file and download the result. Everything here runs on ${PUBLIC_SITE ? 'our' : 'your own'} server unless a card says Sent to AI.`}
      tools={PDF_TOOLS}
    />
  );
}
