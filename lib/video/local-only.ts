// Background FFmpeg and provider jobs cannot finish on Vercel: there is no FFmpeg there and work
// stops once the response is sent. Refuse up front instead of leaving a job running forever.
export function localOnlyResponse({ hasCloudDispatcher = false } = {}): Response | null {
  if (process.env.VERCEL !== '1') return null;
  if (hasCloudDispatcher && process.env.OMNIX_JOB_DISPATCHER === 'cloud-tasks') return null;
  return Response.json(
    { error: 'This tool runs on the local install of OmniX. It is not available on the hosted version.' },
    { status: 503 }
  );
}
