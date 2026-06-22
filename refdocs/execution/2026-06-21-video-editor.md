# Execution — P3 Video Editor

> **Type:** Execution doc (how & in what order). Plan: `refdocs/plans/2026-06-21-video-editor.md`.
> Style follows the P0/P1 execution docs: **test → implement → verify**, function-first, thin slice
> before fan-out. Every `lib/*` unit is a DI factory with an injected fake so `bun test` needs no
> binary/key/network (the established pattern: `anthropic.ts`, `gemini.ts`, `stirling/client.ts`).

**Written:** 2026-06-21, before P3 code.

---

## Environment facts (probed 2026-06-21)

- **bun** 1.3.13 ✓ · **ffmpeg/ffprobe NOT installed** · `vendor/opencut` & `vendor/motionforge` absent.
- Consequence: code + unit tests + `tsc` are the *offline* verification gate for this build; **live
  FFmpeg runs are deferred** (with P1's deferred Stirling sign/HTML/MD checks) to a post-P3 batch,
  after `ffmpeg` is installed (`winget install Gyan.FFmpeg` or `choco install ffmpeg`).
- `FAL_KEY` assumed absent → `generate-video` is built + unit-tested, live-verify deferred (same
  posture P2 took with Gemini billing).

## Scope of THIS build (and the explicit cut line)

**In:** the FFmpeg local lane (trim, transcode, concat, extract-audio, burn-subtitles), the async
job runner + poll endpoint, the two cloud chains (transcribe, generate-video), and a **native video
UI** (config-driven, like `app/pdf/page.tsx`) that exercises all of it.

**Out (carved out, not skipped — documented so nothing is silently missing):**
- **OpenCut timeline-UI embed** (plan item 9) and **MotionForge programmatic gen** (item 10). Both
  require cloning whole third-party Next.js apps into `vendor/` (not present), OpenCut is mid-rewrite,
  and the plan flagged OpenCut as warranting its own sub-plan. → **follow-on `P3-UI`**, separate doc.
- Cloud-GPU (Wan) tail of `generateVideoChain` → **P3.5** (per PRD roadmap).

---

## Task list

### Task 1 — Dependencies & env
- `package.json`: add `fluent-ffmpeg` (dep) + `@types/fluent-ffmpeg` (dev). Run `bun install`.
- `config/env.ts`: add `falKey: () => required('FAL_KEY')` and `ffmpegPath: () => process.env.FFMPEG_PATH`
  (optional override; undefined → fluent-ffmpeg uses PATH).
- `.env.local.example`: document `FAL_KEY=` and optional `FFMPEG_PATH=`.
- **Verify:** `bun install` clean; `bunx tsc --noEmit` clean.

### Task 2 — FFmpeg client (`lib/ffmpeg/client.ts` + `.test.ts`)  ← the testable seam
Design: each method builds a **structured `FfmpegJob`** and hands it to an injected `run`. Tests inject
a fake `run` that captures the job (asserting arg construction — the part with real gotchas). The real
`defaultRun` translates `FfmpegJob` → `fluent-ffmpeg` and wires its `progress`/`end`/`error` events.

```ts
interface FfmpegInput { path: string; inputOptions?: string[] }
interface FfmpegJob { inputs: FfmpegInput[]; outputOptions: string[]; output: string }
type RunFn = (job: FfmpegJob, onProgress?: (pct: number) => void) => Promise<void>;
createFfmpegClient({ run }: { run?: RunFn } = {})  // run defaults to defaultRun (fluent-ffmpeg)
```

Methods (assert the produced `FfmpegJob` in tests):
- `trim(input, output, { start, duration })` → inputOptions `['-ss', start]`, outputOptions `['-t', duration, '-c', 'copy']` (fast input-seek + stream copy = near-instant, no re-encode).
- `transcode(input, output, { videoCodec='libx264', preset='fast', crf=23 })` → outputOptions `['-c:v', videoCodec, '-preset', preset, '-crf', String(crf), '-c:a', 'aac']`.
- `extractAudio(input, output, { codec='libmp3lame' })` → outputOptions `['-vn', '-acodec', codec]`.
- `concat(listFilePath, output)` → input `{ path: listFilePath, inputOptions: ['-f','concat','-safe','0'] }`, outputOptions `['-c','copy']` (concat-demuxer; route writes the temp list file).
- `burnSubtitles(input, subPath, output)` → outputOptions `['-vf', \`subtitles='\${escaped}'\`]` (escape Windows backslashes/colons — assert this in a test; it's the FFmpeg `subtitles` filter's known footgun).
- **Verify:** `bun test lib/ffmpeg` green.

### Task 3 — Async job runner (`lib/video/runner.ts` + `.test.ts`)  ← P3's architectural core
No schema change. Progress lives in a module-level `Map<jobId, number>` (ephemeral; the dev-server
process owns it). Terminal state goes to the existing `jobs` table via `updateJobStatus`.

```ts
startJob(db, { module:'video', type, input_path? }, work): { jobId }   // returns immediately
//   work: (onProgress) => Promise<{ output_path; provider?; cost_estimate? }>
//   on resolve → updateJobStatus 'done'; on reject → 'failed' + error; progress map cleared on finish
getJobProgress(jobId): number | undefined
```
- Test with an injected fake DB (same `freshDb()` `bun:sqlite` pattern as `jobs.test.ts`) + a `work`
  that resolves/rejects and pumps `onProgress`; assert row transitions running→done/failed and that
  progress is tracked then cleared. Use a deferred promise to assert the *immediate* return.
- **Verify:** `bun test lib/video` green.
- **ADR:** record "in-process child + in-memory progress + poll; no external queue" (plan §3 ASSUMED).

### Task 4 — Poll endpoint (`app/api/video/jobs/[id]/route.ts`)
`GET` → `{ job: getJob(db,id), progress: getJobProgress(id) ?? null }`; 404 if no job. No test (thin
glue; covered by runner tests + manual poll).

### Task 5 — Trim (THIN SLICE, synchronous) — `app/api/video/trim/route.ts`
`POST` multipart: `file`, `start` (sec), `duration` (sec). Validate; write upload to a temp input under
workspace; `createFfmpegClient().trim(...)` **awaited** (trim is instant); output
`~/OmniX/workspace/video/trimmed-<jobId>.mp4`; job ledger row. Mirrors `app/api/pdf/rotate/route.ts`.
Proves the whole lane end-to-end before async. **Verify (offline):** `tsc` clean; live run deferred.

### Task 6 — Convert trim path to async + the long ops
Re-point trim through `startJob` (returns `{jobId}`; UI polls) so the pattern is uniform, then add:
- **Task 6a — transcode** `POST /api/video/transcode` (file + target opts) — first real re-encode, async.
- **Task 6b — extract-audio** `POST /api/video/extract-audio` (file) → `.mp3`.
- **Task 6c — concat** `POST /api/video/concat` (files[]) — write temp `concat-list.txt` of the
  uploaded inputs, call `concat`, clean up the list file.
- **Task 6d — burn-subtitles** `POST /api/video/burn-subtitles` (video + `.srt`/`.vtt`).
Each: validate → `startJob` → return `{ jobId }`. **Verify:** `tsc` clean.

### Task 7 — Transcribe (cloud) — `lib/providers/openai-whisper.ts` + `.test.ts`
DI factory `createOpenAIWhisper(client)` calling `client.audio.transcriptions.create({ model:'whisper-1',
file, response_format:'srt' })`; returns `ProviderResult<string>` (SRT text), `provider:'openai-whisper'`,
flat `costEstimate` (Whisper = $0.006/min; estimate from duration if known, else a fixed small value —
note the assumption in a comment, same style as the image cost constants). Add `transcribeChain` to
`config/providers.ts`. Route `POST /api/video/transcribe` (audio/video file) → runChain → write `.srt`
to workspace + job row (reuses OpenAI key; no new key). **Verify:** `bun test` green; `tsc` clean.

### Task 8 — Generate video (cloud) — `lib/providers/fal.ts` + `.test.ts`
DI factory `createFalGenerateVideo(client)` using fal's queue API (`subscribe`/`run`) for a cheap
image→video / text→video model; `GenerateVideoInput { prompt; sourceImage? }` → `ProviderResult<Buffer>`
(downloaded mp4 bytes), `provider:'fal-ai'`, per-call costEstimate. Add `generateVideoChain` (fal →
Higgsfield TODO → Cloud-GPU TODO). Route `POST /api/video/generate` → runChain → write `.mp4` + job
row. `env.falKey()`. **Live-verify deferred** (no FAL_KEY). **Verify:** `bun test` green; `tsc` clean.

### Task 9 — Native video UI — `app/video/page.tsx`
Replace the stub. Config-driven sections (reuse the `FileOpSection` shape from `app/pdf/page.tsx`):
Trim, Transcode, Extract Audio, Concat (multi-file), Burn Subtitles, Transcribe, Generate. For async
ops, poll `GET /api/video/jobs/[id]` every ~1s, show progress %, render `output_path`/error on finish.
**Verify:** `tsc` clean; `bun run build` mentally/actually clean (no SSR import of node-only modules in
client component — UI only `fetch`es).

### Task 10 — Docs
- `DECISIONS.md`: ADR — async runner model; ADR — Whisper/fal chains + deferred keys; note ffmpeg
  binary + FAL_KEY as live-verify prereqs.
- `STATUS.md`: flip P3 row to 🔶 in-progress; add a P3 function table (built / unit-tested / live-verify-pending).
- `CHANGELOG.md`: session entry.

---

## Verification gate for "P3 backend complete"
1. `bun test` — all suites green (existing + new ffmpeg/runner/whisper/fal).
2. `bunx tsc --noEmit` — clean.
3. `bun run build` — succeeds.
Then: **deferred live batch** (post-P3) = install ffmpeg → run trim/transcode/extract/concat/burn for
real; acquire `FAL_KEY` → verify generate; + P1's sign/HTML/Markdown Stirling checks. One Docker/binary
session closes both P1 and P3 live-verification together (per user direction 2026-06-21).
