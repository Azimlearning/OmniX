import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FormFillSection } from '@/components/pdf/FormFillSection';

export default function FormFillPage() {
  return (
    <ToolPageShell module="pdf" moduleLabel="PDF" title="Fill PDF Form" backHref="/pdf">
      <FormFillSection />
    </ToolPageShell>
  );
}
