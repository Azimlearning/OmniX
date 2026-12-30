import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function AutoCaptionsPage() {
  return (
    <ToolPageShell paid module="video" moduleLabel="Video" title="Auto Captions" backHref="/video">
      <FileOpSection
        title="Auto-captions (transcribe to .srt)"
        jobType="transcribe"
        endpoint="/api/video/transcribe"
        fileFields={[{ name: 'file', label: 'Audio or video', accept: 'audio/*,video/*' }]}
        outputHint="The sound goes to OpenAI, which writes down what is said. Use the caption file with Add Subtitles."
      />
    </ToolPageShell>
  );
}
