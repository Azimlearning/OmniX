import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { FileOpSection } from '@/components/video/FileOpSection';

export default function JoinClipsPage() {
  return (
    <ToolPageShell module="video" moduleLabel="Video" title="Join Clips" backHref="/video">
      <FileOpSection
        title="Concatenate clips"
        endpoint="/api/video/concat"
        fileFields={[{ name: 'files', label: 'Videos (2+, same codec/size)', accept: 'video/*', multiple: true, minFiles: 2, reorderable: true }]}
        outputHint="Clips must share codec/resolution for the fast stream-copy join. Drag to set the join order."
      />
    </ToolPageShell>
  );
}
