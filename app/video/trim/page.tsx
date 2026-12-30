import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function TrimClipPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Trim Clip" backHref="/video">
      <FileOpSection
        title="Trim"
        jobType="trim"
        endpoint="/api/video/trim"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
        fields={[
          { name: 'start', label: 'Start (seconds)', type: 'number', defaultValue: '0' },
          { name: 'duration', label: 'Duration (seconds)', type: 'number', defaultValue: '5' },
        ]}
      />
    </ToolPageShell>
  );
}
