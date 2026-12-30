import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/pdf/FileOpSection';

export default function RedactPdfPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Redact PDF" backHref="/pdf">
      <FileOpSection
        title="Redact PDF"
        endpoint="/api/pdf/redact"
        multiple
        fields={[
          { name: 'listOfText', label: 'Words to redact', placeholder: 'confidential, 012-345 6789', hint: 'Separate them with commas. Words inside a photo are only found on pages with no other text, so check the result before you share it.' },
        ]}
        outputHint="Permanently removes the words you list and covers them in black. Pages with a match become images, so nothing can be copied from underneath."
      />
    </ToolPageShell>
  );
}
