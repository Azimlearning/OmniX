import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function TranscodePage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Transcode MP4" backHref="/video">
      <FileOpSection
        title="Transcode to MP4 (H.264)"
        endpoint="/api/video/transcode"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
        fields={[
          { name: 'crf', label: 'Quality CRF (0-51, lower = better, optional)', type: 'number', optional: true },
          { name: 'preset', label: 'Preset (e.g. fast, slow — optional)', optional: true },
        ]}
      />
    </ToolPageShell>
  );
}
