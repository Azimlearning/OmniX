export function DownloadLink({ jobId }: { jobId: string }) {
  return (
    <a className="underline text-sm" href={`/api/workspace/download?jobId=${encodeURIComponent(jobId)}`} download>
      Download result
    </a>
  );
}
