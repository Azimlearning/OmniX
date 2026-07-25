import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function BurnSubtitlesPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Burn Subtitles" backHref="/video">
      <FileOpSection
        title="Burn-in Subtitles"
        endpoint="/api/video/burn-subtitles"
        fileFields={[
          { name: 'file', label: 'Video', accept: 'video/*' },
          { name: 'subtitles', label: 'Subtitles (.srt/.vtt)', accept: '.srt,.vtt,.ass' },
        ]}
      />
    </ToolPageShell>
  );
}
