import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function ExtractAudioPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Extract Audio" backHref="/video">
      <FileOpSection
        title="Extract Audio (MP3)"
        endpoint="/api/video/extract-audio"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
      />
    </ToolPageShell>
  );
}
