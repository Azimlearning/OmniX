import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function BurnSubtitlesPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Add Subtitles" backHref="/video">
      <FileOpSection
        title="Add subtitles"
        jobType="burn-subtitles"
        endpoint="/api/video/burn-subtitles"
        fileFields={[
          { name: 'file', label: 'Video', accept: 'video/*' },
          { name: 'subtitles', label: 'Subtitles (.srt/.vtt)', accept: '.srt,.vtt,.ass' },
        ]}
      />
    </ToolPageShell>
  );
}
