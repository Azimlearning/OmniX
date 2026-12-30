import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function TranscodePage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Convert to MP4" backHref="/video">
      <FileOpSection
        title="Convert to MP4"
        outputHint="Makes a video that plays almost anywhere."
        jobType="transcode"
        endpoint="/api/video/transcode"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
        fields={[
          { name: 'crf', label: 'Quality', type: 'select', defaultValue: '23', options: [{ value: '18', label: 'Best picture, biggest file' }, { value: '23', label: 'Balanced' }, { value: '28', label: 'Smallest file' }] },
        ]}
      />
    </ToolPageShell>
  );
}
