# Plan — P4 Stage C + P5 completion work

> Created 2026-07-21 from the umbrella completion roadmap. This plan covers all remaining
> implementation that does not require an account-holder action. It does not claim live verification
> for paid services whose accounts/endpoints are not configured.

## Scope

### P4 Stage C — video face swap

1. Use the current, documented `fal-ai/pixverse/swap` model for managed video person replacement.
   It accepts a source video and reference image, and returns a video. The route remains async,
   applies the existing consent gate before any upload, and visibly watermarks the finished output.
2. Add an optional RunPod FaceFusion fallback/forced GPU lane behind a narrow worker contract:
   input `{ source_image_base64, source_image_mime_type, target_video_base64, target_video_mime_type }`,
   output `{ video_url }` or `{ video_base64 }`. It is inert until `RUNPOD_FACE_ENDPOINT_ID` is set.
3. Add unit coverage for provider request/result normalization, route validation, and video watermark
   FFmpeg job construction. Live runs remain gated by funded fal/RunPod accounts.

### P5 — cross-module polish

1. Add read-side job history and cost summaries directly from the existing SQLite ledger.
2. Add a dashboard with total/per-module/per-provider spend, status history, safe output downloads,
   and provider-chain/lane configuration visibility.
3. Add a workspace browser using only output paths recorded in the job ledger; never allow arbitrary
   filesystem paths from a request.
4. Surface cost/lane guidance in the relevant UI and finish documentation/environment/README hygiene.

## Non-goals

No account billing changes, secret rotation, Docker setup, RunPod deployment, real-time face swap,
or a local GPU engine. Those need the user’s accounts or hardware. No provider filter bypasses.

## Validation

`bun test`, `bunx tsc --noEmit`, and `bun run build`. Provider/live checks are documented as external
gates rather than represented as complete.
