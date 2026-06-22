# Plan — P3 Video Editor

> **Type:** Plan doc (what & why). Companion execution doc (how & in what order) lives at
> `refdocs/execution/2026-06-21-video-editor.md`. Source of truth for scope is PRD §5.2;
> this plan refines it into a buildable slice order. Build philosophy: **function-first, UI-last;
> never build the second of anything until the first is green end-to-end** (STATUS.md).

**Status:** Draft — written 2026-06-21, before any P3 code. Supersedes nothing; first P3 doc.

---

## 1. Goal

A timeline-based editor for personal short-form content (CapCut-class), backed by **local FFmpeg**
for deterministic cut/encode work and **cloud APIs** for captions and AI video generation. Done =
every P3 function reachable end-to-end (route → job → FFmpeg/provider → output written to
`~/OmniX/workspace/video/` → job ledger row), with the timeline UI layered on last.

## 2. The three lanes (which is which)

| Lane | What | Engine | Notes |
|---|---|---|---|
| **Local (deterministic)** | trim, concat, transcode/convert, extract audio, burn-in subtitles | system **FFmpeg** via `fluent-ffmpeg` | The P3 analog of Stirling PDF — the *only* non-serverless piece, isolated behind one client module so a future Vercel deploy just relocates it (D-09). CPU encoding = **minutes**, not seconds. |
| **Cloud AI** | auto-captions/transcription; text→video & image→video | OpenAI **Whisper API**; **fal.ai** (cheap default) → **Higgsfield** | Goes through the Provider Router with ordered fallback chains, exactly like `analyzeDocumentChain`/`generateImageChain` (PRD §4.3). |
| **Programmatic / UI** | timeline editor; code-generated branded clips | **OpenCut classic** (embed as a route, D-09/D-20); **MotionForge** | UI-heavy embeds — deferred to the UI pass and possibly their own sub-plan. |

## 3. The one load-bearing decision: async job execution

This is the architectural pivot of P3 and the reason it's "most complex" (PRD §9 roadmap).

**Today** the job model is *synchronous-in-route*: the route handler `await`s the whole operation
(Stirling call, Claude call) then returns the finished job. That was fine for P1/P2 because those
operations are fast. **A CPU FFmpeg encode of a real clip takes minutes** — holding an HTTP request
open that long will time out, and it violates CLAUDE.md hard-constraint #7 ("heavy/generative work
is an async job. Submit → jobId → poll/stream").

**Decision (to be logged as an ADR):** P3 introduces a *real* async runner, but not on day one —
build philosophy says prove the FFmpeg wiring with a thin synchronous slice first, then make it async
before the first genuinely long operation.

- **Thin slice (trim):** may run **synchronously** in the route. A trim is near-instant (stream copy,
  no re-encode), so it proves the entire FFmpeg lane — binary detection, `fluent-ffmpeg` wiring, job
  row, large-file upload, output write — without needing the async machinery yet. This is the "merge
  PDFs" of P3.
- **Async runner (built immediately after the thin slice, before transcode/concat):** POST starts
  FFmpeg, **returns `{ jobId, status: 'running' }` immediately**; `fluent-ffmpeg`'s `.on('progress')`
  updates a progress field and `.on('end')`/`.on('error')` flip the SQLite row to `done`/`failed`.
  The child process runs in the dev server's Node process (single-user local tool — no external queue
  needed). Client polls **`GET /api/video/jobs/[id]`**. This is the simplest pattern that is genuinely
  async and reuses the existing `jobs` table unchanged.

> **ASSUMED:** an in-process child-process + poll model is sufficient for a single-user local tool;
> no Redis/BullMQ/external worker. Revisit only if multi-job concurrency or crash-recovery becomes a
> real need. Surfaced here per CLAUDE.md "log decisions as ADRs / mark assumptions."

## 4. Function list & slice order (function-first)

Backend first, in this order. Each is green E2E before the next starts.

1. **Trim / cut** — *thin slice, synchronous.* `POST /api/video/trim` (file + start + duration) →
   `fluent-ffmpeg` stream-copy → `~/OmniX/workspace/video/trimmed-<id>.mp4`. Proves the lane.
2. **Async job runner + poll endpoint** — infra. `GET /api/video/jobs/[id]`; convert trim (and all
   later ops) to fire-and-poll. Adds a `progress` concept (stored in `jobs.error`? no — see exec doc;
   likely a lightweight column or reuse). *Built before any re-encoding op.*
3. **Transcode / format-convert** — `POST /api/video/transcode` (first real long, async) — e.g. mov→mp4,
   resolution/bitrate. Validates the async path end-to-end with a real multi-second encode.
4. **Concat** — join multiple clips (the multi-input op; needs a concat-demuxer temp list file).
5. **Extract audio** — `…/extract-audio` → mp3/wav. Cheap; also the natural input to transcription.
6. **Burn-in subtitles** — `…/burn-subtitles` (video + .srt/.vtt) → FFmpeg `subtitles` filter. Pairs
   with #7's output.
7. **Transcribe / auto-captions (cloud)** — `transcribeChain` (OpenAI Whisper API → fal wizper later).
   New `lib/providers/openai-whisper.ts` (DI + fake-client test, same pattern as the others). Output
   `.srt`/`.vtt`; feeds #6.
8. **Generate video (cloud)** — `generateVideoChain`: fal.ai cheap img→vid / txt→vid → Higgsfield →
   (Cloud-GPU Wan deferred to P3.5). New `lib/providers/fal.ts`.
9. **Timeline UI (last)** — embed **OpenCut classic** as a route. Heavy; may get its own sub-plan.
10. **MotionForge** — programmatic-gen engine, embedded. Last.

**Cut line for "P3 core done":** items 1–8 (all functions) green; 9–10 are the UI/embed pass.

## 5. New infrastructure / dependencies

- **FFmpeg binary** — system install (LGPL/GPL, called as external binary, not linked → safe per PRD §8).
  Detect at startup; fail clean with a clear message if absent (mirror how Stirling URL is resolved).
- **npm:** `fluent-ffmpeg` + `@types/fluent-ffmpeg` (dev). No other runtime deps for the local lane.
- **`FAL_KEY`** — fal.ai, for `generateVideo`. **ASSUMED not yet acquired** → function #8 gets built +
  unit-tested but live-verification is blocked until the key exists, exactly the situation Gemini hit
  (STATUS.md P2 note). `env.ts` gains `falKey()`.
- **OpenAI key** — already present (powers gpt-image); Whisper reuses it. No new key for #7.
- **Workspace:** outputs under `~/OmniX/workspace/video/`. Video files are large — **watch disk**
  (C: was ~91% full; see memory `disk-pressure-dev-machine`). Consider a cleanup note in STATUS.

## 6. Provider chains to add (`config/providers.ts`)

```
transcribeChain:     openai-whisper            → [fal-wizper]        (later)
generateVideoChain:  fal-ai (cheap img→vid)    → higgsfield          → [cloud-gpu-wan in P3.5]
```

Each entry is a `ProviderChainEntry` with a DI factory + fake-client unit test — no new router code
needed (`runChain` is generic). This is the established pattern; P3 only adds chain entries + provider
modules.

## 7. Risks & how we de-risk

| Risk | Mitigation |
|---|---|
| Long encodes time out an HTTP request | Async runner (item 2) before any re-encode (item 3). |
| FFmpeg binary missing / wrong PATH on Windows | Detect early; clear error; document install in STATUS "how to run". |
| Disk fills mid-encode (C: ~91%) | Warn in docs; keep outputs in workspace; revisit a cleanup/retention step. |
| `FAL_KEY` not acquired | Build + unit-test #8; mark live-verification pending (same as Gemini billing). |
| OpenCut embed is a whole app | Treat #9 as its own slice/sub-plan; do not block #1–8 on it. |

## 8. Out of scope for P3 (explicit)

- Cloud-GPU (RunPod/Wan) lane → **P3.5**.
- Real-time anything, face features → **P4**.
- Multi-job parallelism, crash-recovery, distributed queue → only if a real need appears (see §3 ASSUMED).

---

*Next: the execution doc turns §4 into a TDD task list (test → implement → verify), starting with the
trim thin slice.*
