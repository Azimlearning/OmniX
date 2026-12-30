'use client';

import { useViewer } from '@/lib/visitor-client';

/** On a paid tool's page: says up front when it will not run for this visitor. */
export function VisitorNote() {
  const viewer = useViewer();
  if (!viewer?.visitor) return null;
  return (
    <p className="visitor-note" role="note">
      {viewer.ai
        ? 'This tool uses paid AI. The owner of this site covers a small shared amount each day, so it may run out.'
        : 'This tool uses paid AI, which is closed to visitors right now. All the other tools are free to use.'}
    </p>
  );
}
