import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function WatermarkPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Watermark" backHref="/pdf">
      <FileOpSection
        title="Watermark"
        endpoint="/api/pdf/watermark"
        multiple
        fields={[
          { name: 'watermarkText', label: 'Watermark text', placeholder: 'DRAFT' },
        ]}
        outputHint="Prints large, see-through text across every page. Choose several PDFs to get a .zip back."
      />
    </ToolPageShell>
  );
}
