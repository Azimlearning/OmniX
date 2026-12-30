import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function JoinClipsPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Join Clips" backHref="/video">
      <FileOpSection
        title="Join clips"
        jobType="concat"
        endpoint="/api/video/concat"
        fileFields={[{ name: 'files', label: 'Videos (2 or more)', accept: 'video/*', multiple: true, minFiles: 2, reorderable: true }]}
        outputHint="Matching clips join instantly. Different clips are re-encoded to the size of the first one. Drag to set the join order."
      />
    </ToolPageShell>
  );
}
