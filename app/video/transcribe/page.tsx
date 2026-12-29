import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function AutoCaptionsPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Auto Captions" backHref="/video">
      <FileOpSection
        title="Auto-captions (transcribe to .srt)"
        endpoint="/api/video/transcribe"
        fileFields={[{ name: 'file', label: 'Audio or video', accept: 'audio/*,video/*' }]}
        outputHint="Uses OpenAI Whisper. The .srt output can be fed into Burn-in Subtitles."
      />
    </ToolPageShell>
  );
}
