import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function WatermarkPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Watermark" backHref="/pdf">
      <FileOpSection
        title="Watermark"
        endpoint="/api/pdf/watermark"
        multiple
        fields={[{ name: 'watermarkText', label: 'Watermark text', placeholder: 'DRAFT' }]}
        outputHint="Select more than one PDF to watermark them all with the same text (returned as a .zip)."
      />
    </ToolPageShell>
  );
}
