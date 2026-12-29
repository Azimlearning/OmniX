import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function PdfToImagePage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="PDF to Image" backHref="/pdf">
      <FileOpSection
        title="PDF to Image"
        endpoint="/api/pdf/convert-to-image"
        multiple
        fields={[
          { name: 'format', label: 'Format', type: 'select', options: [{ value: 'png', label: 'PNG: sharpest text' }, { value: 'jpeg', label: 'JPEG: smaller files' }, { value: 'webp', label: 'WebP: smallest files' }] },
          { name: 'dpi', label: 'Resolution', type: 'select', defaultValue: '150', options: [{ value: '96', label: 'Screen (96 DPI)' }, { value: '150', label: 'Standard (150 DPI)' }, { value: '300', label: 'Print (300 DPI)' }] },
        ]}
        outputHint="Saves every page as a picture. More than one page comes back as a .zip."
      />
    </ToolPageShell>
  );
}
