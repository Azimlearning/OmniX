# OmniX media worker

This private Cloud Run service currently implements the production vertical slice for `video/trim`.
It accepts only signed Cloud Tasks payloads at `POST /tasks`, reads/writes private Vercel Blob assets,
uses `/tmp` for FFmpeg intermediates, then sends a signed callback to the Vercel application.

Required runtime secrets: `BLOB_READ_WRITE_TOKEN`, `OMNIX_WORKER_SIGNING_SECRET`, and
`OMNIX_CALLBACK_URL` (for example `https://your-app.vercel.app/api/internal/jobs/callback`). Set
Cloud Run ingress to internal/IAM and configure Cloud Tasks OIDC for the service account. Start with
Cloud Run concurrency `1`, min instances `0`, a 60-minute request timeout, and a bounded task retry
policy. Do not expose this service as a public application endpoint.
