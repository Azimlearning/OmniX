import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function WatermarkPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Watermark" backHref="/pdf">
      <FileOpSection
        title="Watermark"
        endpoint="/api/pdf/watermark"
        fields={[{ name: 'watermarkText', label: 'Watermark text', placeholder: 'DRAFT' }]}
      />
    </ToolPageShell>
  );
}
