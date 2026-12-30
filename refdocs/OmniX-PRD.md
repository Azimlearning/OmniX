# OmniX — Product Requirements Document (PRD)

> **OmniX** is a **local-first**, single-user AI creative super-tool that unifies PDF management, video editing, image editing, and AI face features behind one Next.js app. Deterministic file work runs locally; generative AI runs through **pay-per-use cloud APIs** (no subscriptions, no local GPU required).

- **Owner:** Single user (personal tool — no multi-tenancy, no auth, no other users ever)
- **Status:** Planning / pre-implementation
- **Last updated:** June 2026
- **Source of record:** [omnix-sources.md](omnix-sources.md) (research & raw tool references)
- **This document supersedes** the "100% local, no cloud" framing in the source doc — see [§2 Revised Product Principles](#2-revised-product-principles) for why.

> **Update 2026-12-30 (ADR-038):** the hosted site is open to the public, with a separate signed-in owner. "Single-user" below describes a copy run on your own computer.

---

## 1. Context & Hard Constraints

These constraints are **confirmed from the brainstorming interview** and drive every downstream decision.

| Constraint | Value | Consequence |
|---|---|---|
| **Users** | Exactly one (you) | No auth, no accounts, no per-user data isolation, no rate limiting |
| **Hardware** | Midrange laptop, **CPU only** — no NVIDIA/CUDA, no Apple M-series | Local Stable Diffusion, FaceFusion, and local Whisper are **not viable** — these move to cloud APIs |
| **Cost model** | **Pay-per-use API credits only** — no monthly subscriptions | Prefer per-call APIs (OpenAI, Gemini, fal.ai, Anthropic). Avoid plan-locked services |
| **Existing credits** | OpenAI (have), OpenRouter premium (have) | Reuse OpenAI for image + transcription; OpenRouter for LLM text only (not video gen) |
| **APIs to acquire** | Anthropic (Claude), Google Gemini (Nano Banana), Higgsfield, fal.ai | See [§4 API & Cost Strategy](#4-api--cost-strategy) |
| **Scope** | **All 4 modules, full feature set** — not an MVP | Phased build, but every module is in scope (see [§9 Roadmap](#9-build-roadmap)) |
| **Deployment** | **Local-first now**, Vercel as a *future* option | Architecture must separate "needs local file/Docker access" from "stateless API orchestration" |

---

## 2. Revised Product Principles

The source doc promised "Runs 100% locally — nothing leaves your machine." **On a CPU-only laptop this is no longer achievable** for the generative-AI features, because ComfyUI/Stable Diffusion, FaceFusion, and local Whisper all require a GPU to be usable. Rather than carry a false promise, OmniX adopts a **local-first, cloud-assisted** model:

1. **Local-first for file handling & deterministic ops.** PDF operations, video cut/encode/transcode, and file storage happen on your machine. Your files live in a local working directory.
2. **Cloud APIs, opt-in & pay-per-use, for generative AI.** Image generation/editing, video generation, face swap, transcription, and document intelligence call external APIs only when you invoke an AI action. Nothing is uploaded unless you click an AI button.
3. **Single orchestrating frontend.** One Next.js app is the control plane for all four modules and all backends (local Docker services + cloud APIs).
4. **Forkable / auditable stack.** Every third-party component is open source and cloned into the repo so it's inspectable and pinnable (see [§7 Repository Sourcing Plan](#7-repository-sourcing-plan)).
5. **Privacy by disclosure.** The UI clearly labels which actions are local (🟢) vs which send data to a cloud API (☁️), and which provider receives it.

---

## 3. System Architecture (CPU-only revision)

```
┌────────────────────────────────────────────────────────────────────┐
│                     Next.js App (App Router)                        │
│   OmniX shell · module router · job queue · PROVIDER ROUTER         │
│   PDF │ Video │ Image │ Face          (Zustand state, Tailwind)     │
└───┬──────────────┬───────────────────┬──────────────────┬──────────┘
    │ local REST   │ managed cloud API  │ browser (WASM)   │ rented GPU
    ▼              ▼                    ▼                  ▼
┌──────────┐ ┌──────────────────┐ ┌───────────────┐ ┌──────────────────┐
│ LOCAL    │ │ MANAGED CLOUD    │ │ BROWSER-SIDE  │ │ CLOUD-GPU LANE   │
│ (Docker) │ │ (cheap default)  │ │ (no server)   │ │ (unrestricted)   │
│          │ │                  │ │               │ │ pay-per-hour     │
│ Stirling │ │ Claude (text)    │ │ MediaPipe     │ │                  │
│  PDF     │ │ Nano Banana(img) │ │ JeelizFace    │ │ RunPod / fal.ai  │
│ FFmpeg   │ │ gpt-image (img)  │ │  Filter (AR)  │ │  serverless GPU  │
│ Local FS │ │ Whisper (audio)  │ │               │ │ → ComfyUI/Flux   │
│ SQLite   │ │ fal.ai (gateway) │ │               │ │ → Wan (video)    │
│          │ │ Higgsfield (vid) │ │               │ │ → FaceFusion swap│
└──────────┘ └──────────────────┘ └───────────────┘ └──────────────────┘
        guardrails inherited from provider ▲      ▲ few/no guardrails
```

### 3.1 Tier definitions

- **Local tier** — runs on your laptop. Stirling PDF (Docker container), FFmpeg (invoked as CLI/`fluent-ffmpeg` from a Next.js route handler or a small Node worker), SQLite, and a local working-directory file store. CPU-fine.
- **Managed cloud tier** — stateless HTTPS calls to pay-per-use APIs (Claude, Nano Banana, gpt-image, Whisper, fal.ai, Higgsfield). The **cheap, fast default** for each function. Content filters are enforced by each provider and **cannot be removed app-side** (see [§4.4](#44-content-moderation-reality--the-unrestricted-lane)).
- **Browser tier** — MediaPipe + JeelizFaceFilter run entirely in the browser via WASM/WebGL. Real-time AR face filters need no server and no GPU server — they use the client's webcam and CPU/GPU directly.
- **Cloud-GPU lane (unrestricted)** — rented GPU **by the hour** (RunPod, Vast.ai, or fal.ai serverless GPU) running **open-weight models** (Flux/SDXL for images, Wan for video, open face-swap models). Pay-per-use, **no hardware**, and far fewer false-positive refusals than consumer APIs. This is the lane that satisfies the "I don't want the consumer-API guardrails" requirement. Spun up on demand, torn down after the job to avoid idle cost. See [§4.4](#44-content-moderation-reality--the-unrestricted-lane).
- **Local-generation lane (optional, GPU-recommended)** — the same open-weight engines (ComfyUI/InvokeAI, FaceFusion, Wunjo) installed and run **on your own machine** as backend services. This gives a **fully private, zero-marginal-cost, no-guardrail** option. On the current CPU-only laptop these run but are **slow** (minutes per image, impractical for video) — so they're **opt-in and off by default**. The moment a GPU is added (local box, eGPU), this lane becomes the primary generation path with no architecture change. Same engines as the Cloud-GPU lane → the work to wire one is reused for the other (D-19).

### 3.2 Why this maps cleanly to a future Vercel deploy

- **Cloud-tier + browser-tier** are already Vercel-native (stateless API routes + client components).
- **Local-tier** (Stirling PDF Docker, FFmpeg, local filesystem) is the *only* part that can't run on Vercel serverless. When/if you deploy, those two move to a small always-on box (a $5 VPS, Fly.io machine, or a Dockerized sidecar) and the Next.js app points at them via env var. **No rewrite required** — just a config swap of `STIRLING_PDF_URL` and the FFmpeg execution strategy. This is a future decision, recorded in [§10 Decision Log](#10-decision-log) (D-09), not built now.

### 3.3 Job model

Generative and heavy operations are **asynchronous jobs**. The UI submits a job, gets a `jobId`, and polls/streams status. This matters because (a) FFmpeg encodes are slow on CPU, and (b) cloud video gen (Higgsfield/fal.ai) is inherently queue-based. A single local **SQLite** DB (via `better-sqlite3` or Drizzle) tracks job rows: `{ id, module, type, status, input_path, output_path, provider, cost_estimate, created_at }`. This also becomes your local history/audit trail.

---

## 4. API & Cost Strategy

All pay-per-use. Keys stored in `.env.local` (server-side only, never `NEXT_PUBLIC_`).

| Capability | Primary provider | Model / endpoint | Approx. cost | Status |
|---|---|---|---|---|
| Document intelligence (summarize, Q&A, extract, rewrite) | **Anthropic Claude** | `claude-opus-4-8` / `claude-sonnet-4-6` | per-token | **acquire** |
| Image generation & editing (inpaint, style, object swap) | **Google Gemini** | `gemini-2.5-flash-image` ("Nano Banana") | ~$0.039 / image | **acquire** |
| Image generation (alt / fallback) | **OpenAI** | `gpt-image-1` (gpt-image) | per-image | **have credits** |
| Transcription / captions | **OpenAI** | `whisper-1` (Whisper API) | ~$0.006 / min | **have credits** |
| Face swap (image + video) | **fal.ai** | `fal-ai/face-swap`, Easel "Advanced Face Swap" | per-call | **acquire** |
| Video generation (text→video, image→video) | **Higgsfield AI** | Higgsfield API (credit-based) | credit tiers | **acquire** |
| Video gen (alt gateway, many models) | **fal.ai** | image-to-video models (Kling, Wan, etc.) | per-call | **acquire (same key as face swap)** |
| LLM text reasoning (captions, prompt expansion, metadata) | **OpenRouter** | any text model | per-token | **have premium** |
| Multi-model fallback gateway (video/face/image) | **Replicate** (optional) | hosted open models | per-call | optional add |
| **Unrestricted lane** (open models, fewer guardrails) | **RunPod / Vast.ai / fal.ai GPU** | ComfyUI+Flux, Wan, FaceFusion | **per-hour** | **acquire (one of)** |

### 4.1 Provider notes & corrections (verified June 2026)

- **Higgsfield AI** (note the spelling — double-g): API access is tied to your account; you generate an API key from the dashboard/developer settings. It does **image→video** and **text→video**. ([review](https://ucstrategies.com/news/higgsfield-ai-review-2026-pros-cons-pricing-features/), [API listing](https://www.pixazo.ai/models/higgsfield))
- **Nano Banana** = `gemini-2.5-flash-image`, GA since Oct 2025, ~$0.039/image (1290 output tokens/image). Supports targeted edits, inpainting, style transfer, object swap, and multi-image blending — ideal for the Image module's AI layer. ([Gemini API docs](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash-image))
- **fal.ai** is the recommended single gateway: one `FAL_KEY`, async queue pattern, covers **both** face swap and image→video. Endpoints incl. `fal-ai/face-swap` and `easel-ai/advanced-face-swap`. ([face swap API](https://fal.ai/models/easel-ai/advanced-face-swap/api), [image-to-video](https://fal.ai/explore/image-to-video-apis))
- **"FaceHugger"** — could not be verified as a real product/API (likely a mix-up with *Hugging Face* or *FaceFusion*). **Not used.** Face swap is routed through fal.ai instead. If you have a specific link, we can re-evaluate.
- **OpenRouter** routes **text/LLM** models and **some image-output models** (it lists Nano Banana). It is **NOT** a source for **video generation, face swap, or audio transcription**. So it works as a final fallback for the **text** and **image** functions only — for video/face/audio the multi-model fallback gateway is **fal.ai** (and optionally Replicate). This corrects the earlier "OpenRouter is the final fallback for everything" assumption (D-11, D-12).

### 4.2 Cost strategy — cheapest defaults, escalate on failure (confirmed)

The provider router defaults to the **cheapest model that does the job**, and only falls through to a pricier provider on **error, rate-limit, or unusable output**:

- Images → **Nano Banana** (~$0.039/img) before gpt-image or premium fal models.
- PDF/text → **Claude Sonnet** before Opus; OpenRouter cheap models as deep fallback.
- Video → cheapest acceptable fal.ai model before premium Higgsfield tiers.
- The managed cloud tier is always tried **before** the cloud-GPU lane (the GPU lane costs per-hour and is reserved for "the cheap API refused or can't do it").
- Every AI action shows an **estimated cost** before running; the SQLite `api_calls` table logs actual provider + cost → a local "spend so far" view (D-07).

### 4.3 Provider Abstraction Layer (the "provider router")

A single internal module exposes capability-level functions — `generateImage()`, `editImage()`, `generateVideo()`, `swapFace()`, `transcribe()`, `analyzeDocument()` — each backed by an **ordered provider chain**. On failure it advances to the next provider automatically and records which one succeeded.

Each chain can include up to three **kinds** of provider: `managed` (cheap cloud API), `gpu` (rented Cloud-GPU, unrestricted), and `local` (your own machine, private/free, GPU-recommended).

| Function | Chain (default → fallback → … → last resort) | Local option |
|---|---|---|
| `analyzeDocument` (text) | Claude Sonnet → OpenAI GPT → OpenRouter (cheap text) | local LLM (Ollama) if added |
| `generateImage` / `editImage` | Nano Banana → OpenAI gpt-image → fal.ai (Flux) → OpenRouter (image) → **Cloud-GPU (ComfyUI/Flux)** | **local ComfyUI/InvokeAI** |
| `generateVideo` | fal.ai (cheap img→vid) → Higgsfield → Replicate → **Cloud-GPU (Wan)** | local Wan (GPU only) |
| `swapFace` (photo/video) | fal.ai face-swap → Replicate/Segmind → **Cloud-GPU (FaceFusion)** | **local FaceFusion** |
| `transcribe` | OpenAI Whisper → fal.ai (wizper) → Deepgram | local Whisper (GPU-rec.) |

- Each function is config-driven (an ordered array in `config/providers.ts`) so you can reorder/add providers — including inserting a `local` provider — without code changes.
- The **Cloud-GPU lane is the *last* resort** in chains where it appears — used when managed APIs **refuse** (guardrails) or **lack the capability**, since it costs per-hour. You can also **force** a function onto the GPU lane *or* the local lane per-action via a UI toggle ("use unrestricted" / "run locally").
- **Local providers are off by default** on CPU-only hardware (too slow) but are first-class in the config — flip them to the front of any chain once a GPU exists.

### 4.4 Content moderation reality & the unrestricted lane

**The honest constraint:** when generation runs on a managed provider (OpenAI, Gemini, fal.ai's hosted endpoints, Higgsfield), that provider's content filter executes **on their servers**. OmniX **cannot remove or bypass** it — the request is refused before a result is returned. No app-side wrapper changes this.

**The resolution (confirmed: add the cloud-GPU lane):** to get genuinely fewer restrictions, OmniX runs **open-weight models on a rented GPU** (RunPod / Vast.ai / fal.ai serverless GPU). Open models (Flux, SDXL, Wan, open face-swap) have far fewer false-positive refusals and are legal to self-host. This is **pay-per-hour** (matches the no-subscription rule) and needs **no local hardware**. The lane is spun up on demand and torn down after the job.

**The boundary OmniX keeps (non-negotiable, D-15/D-16):** the unrestricted lane exists to remove *false-positive* friction on legitimate creative work — not to produce **illegal content**. For **face swap of real, identifiable people**, OmniX retains: (a) an output watermark/C2PA-metadata option, and (b) a consent reminder. OmniX will not be designed to generate CSAM, non-consensual intimate imagery, or content for fraud/impersonation. This guidance lives in the product, not just this doc.

---

## 5. Module Specifications

Each module lists: **goal**, **local vs cloud split**, **features**, and **source components** (full sourcing in [§7](#7-repository-sourcing-plan)).

### 5.1 Module 1 — PDF Manager 🟢 (mostly local)

**Goal:** Replace iLovePDF / Smallpdf / Acrobat for personal PDF work, with an AI layer for document understanding.

**Split:** Core engine **local** (Stirling PDF Docker, CPU-fine). AI layer **cloud** (Claude).

**Features**
- *Local (Stirling PDF REST API):* merge, split, compress, rotate, reorder, OCR (Tesseract), convert (PDF↔Word/Image/HTML, Markdown↔PDF), sign, watermark, redact, batch pipelines.
- *Cloud (Claude):* summarize a PDF, Q&A over a document, extract structured data (tables/fields → JSON), rewrite/condense sections.
- *Cloud (Gemini/OpenAI image, optional):* visual edits on rendered PDF pages (inpaint a region, enhance a scanned page).

**Components:** [Stirling PDF](https://github.com/Stirling-Tools/Stirling-PDF) (⭐76k, MIT) — run as Docker service `docker.stirlingpdf.com/stirlingtools/stirling-pdf:latest`, integrate via its REST API.

### 5.2 Module 2 — Video Editor 🟢☁️ (local cut/encode + cloud AI)

**Goal:** Timeline-based editor (CapCut-class) for personal short-form content, plus AI captions and AI video generation.

**Split:** Timeline UI = **forked open-source**. Processing = **local FFmpeg** (CPU, slower but fine for personal clips). Captions + generation = **cloud**.

**Features**
- *Editor UI (fork OpenCut):* timeline, trim, split, layer tracks, text overlays, export.
- *Local (FFmpeg):* cut, concat, transcode, format convert, extract audio, burn-in subtitles. CPU encoding — expect minutes, not seconds, for long clips; show progress via job model.
- *Cloud (OpenAI Whisper API):* auto-captions/subtitles (replaces local Whisper, which won't run CPU-only).
- *Cloud (Higgsfield / fal.ai):* text→video and image→video generation for reels/shorts/B-roll.
- *Programmatic (MotionForge):* code-generated branded clips, intros, animated captions (React/Remotion-style, but MIT-licensed).

**Components:** [OpenCut](https://github.com/OpenCut-app/OpenCut) (⭐55.9k, MIT) — **fork/embed**; note it's mid-rewrite, stable = `opencut-app/opencut-classic`. [FFmpeg](https://github.com/FFmpeg/FFmpeg) — installed binary, called via `fluent-ffmpeg`. [MotionForge](https://github.com/codedbytahir/motionforge) (MIT) — embed as the programmatic-gen engine (free Remotion alternative). Whisper → **API, not the local repo**.

### 5.3 Module 3 — Image Editor ☁️ (cloud-AI centric)

**Goal:** Photoshop-class edits + AI image generation/editing, without a local GPU.

**Split:** Manual raster editing = **browser-based canvas**. AI features = **cloud** (Nano Banana primary, OpenAI gpt-image fallback). ComfyUI/InvokeAI are **reference only** (GPU-bound; not run locally).

**Features**
- *Manual (browser canvas):* layers, crop, resize, filters, masks, text. Use a JS canvas editor library (see Open Questions OQ-2 — likely a React canvas lib rather than embedding GIMP).
- *Cloud (Gemini 2.5 Flash Image / Nano Banana):* inpainting, background removal, object swap/removal, style transfer, prompt-based edits, multi-image blend.
- *Cloud (OpenAI gpt-image):* alternative generation/edit path using existing credits.

**Components:** [ComfyUI](https://github.com/comfyanonymous/ComfyUI) (⭐73k, GPL) & [InvokeAI](https://github.com/invoke-ai/InvokeAI) (⭐24k, Apache-2.0) — **reference only** for UX/pipeline ideas (would be the local engines *if* you later add a GPU box — recorded as D-08). [GIMP](https://github.com/GNOME/gimp) (GPL) & [Photopea](https://www.photopea.com) — **UI/UX reference**. Manual editing implemented with a browser canvas lib (decision deferred, OQ-2).

### 5.4 Module 4 — AI Face / Face Swap ☁️🟢 (cloud swap + browser AR)

**Goal:** Face swap on photos/videos (cloud) and real-time browser AR face filters (local, in-browser).

**Split (confirmed):** Photo + video face swap = **cloud** (fal.ai default; Cloud-GPU FaceFusion as unrestricted fallback). Real-time AR filters = **browser** (MediaPipe + Jeeliz) **now**. Real-time *swap* = **later, via the Cloud-GPU lane** (network latency expected) — not blocked on local hardware.

**Features**
- *Photo face swap (cloud):* `fal-ai/face-swap` / Easel Advanced Face Swap → fallback Replicate/Segmind → Cloud-GPU FaceFusion (`inswapper`/`simswap`) if refused.
- *Video face swap (cloud):* fal.ai video face animation (async/queue) → Cloud-GPU FaceFusion for longer/unrestricted jobs.
- *Real-time AR filters (browser, ships first):* live webcam filters, face-landmark overlays, filter try-on via JeelizFaceFilter + MediaPipe — client-side, **no upload**, no GPU server.
- *Real-time swap (Phase 4+, Cloud-GPU lane):* stream frames to a rented-GPU FaceFusion/Deep-Live-Cam worker. Aspirational; accept latency. Browser AR covers the "instant" need until then.

**Components:** [FaceFusion](https://github.com/facefusion/facefusion) (⭐28.8k) — **reference + Cloud-GPU worker** (run on rented GPU, not the laptop; fal.ai is the cheap default). [Deep-Live-Cam](https://github.com/hacksider/Deep-Live-Cam) — **reference** for the future real-time Cloud-GPU swap. [Wunjo CE](https://github.com/wunjo-ce/wunjo) (⭐1.2k, MIT) — reference for extended features (lip sync, voice clone), cloud-GPU-routable later. [JeelizFaceFilter](https://github.com/jeeliz/jeelizFaceFilter) (Apache-2.0) — **embed** (React/Three Fiber boilerplate included). [MediaPipe](https://github.com/google-ai-edge/mediapipe) (⭐30k, Apache-2.0) — use via `@mediapipe/tasks-vision` npm, **embed**.

> **Ethics/safety note:** Face-swap features carry deepfake-misuse risk. Even as a personal tool, OmniX should (a) keep an output watermark/metadata tag option, and (b) not be designed to defeat provider content filters. Recorded as D-10.

---

## 6. Cross-Cutting Technical Decisions

| Area | Decision | Rationale |
|---|---|---|
| Framework | Next.js 14+ App Router, TypeScript | Matches source doc; one app orchestrates all modules; Vercel-ready |
| Styling | Tailwind CSS + Framer Motion | Per source doc |
| State | Zustand | Lightweight, per source doc; OpenCut already uses it |
| Local job/state store | SQLite (`better-sqlite3` or Drizzle) | Tracks async jobs, history, and per-call cost; no server DB needed for single user |
| API key handling | Server-only env vars, called from route handlers | Keys never reach browser; works the same local & on Vercel |
| Heavy local exec | FFmpeg + Stirling PDF via Docker Compose | Isolates the two non-serverless pieces; clean future-deploy boundary |
| Package manager | `pnpm` (or `bun`, since OpenCut uses Bun) | Decide at scaffold time (OQ-3) |
| Monorepo? | Single Next.js app + `vendor/` for forks | Avoids monorepo overhead for a solo project (YAGNI) |

---

## 7. Repository Sourcing Plan

Every external repo is **cloned into the project** so it's auditable and version-pinned. Repos fall into four integration modes:

- **🔧 FORK/EMBED** — code becomes part of OmniX (timeline UI, AR filters, programmatic video).
- **🐳 RUN AS SERVICE** — run as a container/binary; integrate via its API (don't modify).
- **🖥️ OPTIONAL LOCAL ENGINE** — installable backend that *can* generate locally (private/free, **GPU-recommended**); off by default on CPU, first-class once a GPU exists. Same engine as the Cloud-GPU lane. Also serves as code/UX reference.
- **📖 REFERENCE** — study the code/UX; not run as an engine.
- **☁️ REPLACED BY API** — the repo's capability is delivered by a cloud API by default.

| Repo | URL | License | Mode | Lands in | Purpose |
|---|---|---|---|---|---|
| Stirling-PDF | `https://github.com/Stirling-Tools/Stirling-PDF` | MIT | 🐳 RUN AS SERVICE | `vendor/stirling-pdf` (+ Docker image) | PDF engine via REST |
| OpenCut | `https://github.com/OpenCut-app/OpenCut` | MIT | 🔧 FORK/EMBED | `vendor/opencut` | Video timeline UI |
| FFmpeg | `https://github.com/FFmpeg/FFmpeg` | LGPL/GPL | 🐳 RUN AS SERVICE (binary) | system install | Video processing |
| MotionForge | `https://github.com/codedbytahir/motionforge` | MIT | 🔧 FORK/EMBED | `vendor/motionforge` | Programmatic video gen |
| JeelizFaceFilter | `https://github.com/jeeliz/jeelizFaceFilter` | Apache-2.0 | 🔧 FORK/EMBED | `vendor/jeeliz` | Browser AR filters |
| MediaPipe | `https://github.com/google-ai-edge/mediapipe` | Apache-2.0 | 🔧 EMBED (npm) | `@mediapipe/tasks-vision` | Face landmarks |
| ComfyUI | `https://github.com/comfyanonymous/ComfyUI` | GPL | 🖥️ OPTIONAL LOCAL ENGINE | `engines/comfyui` | Local image gen/edit (also Cloud-GPU lane) |
| InvokeAI | `https://github.com/invoke-ai/InvokeAI` | Apache-2.0 | 🖥️ OPTIONAL LOCAL ENGINE | `engines/invokeai` | Local image gen/edit (friendlier UI) |
| FaceFusion | `https://github.com/facefusion/facefusion` | (see repo) | 🖥️ OPTIONAL LOCAL ENGINE | `engines/facefusion` | Local face swap (also Cloud-GPU lane) |
| Wunjo CE | `https://github.com/wunjo-ce/wunjo` | MIT | 🖥️ OPTIONAL LOCAL ENGINE | `engines/wunjo` | Local lip-sync / voice / extras |
| Deep-Live-Cam | `https://github.com/hacksider/Deep-Live-Cam` | (see repo) | 🖥️ OPTIONAL LOCAL ENGINE | `engines/deep-live-cam` | Local real-time swap (future) |
| GIMP | `https://github.com/GNOME/gimp` | GPL | 📖 REFERENCE | `reference/gimp` | Editor feature/UX reference |
| OpenAI Whisper | `https://github.com/openai/whisper` | MIT | ☁️ REPLACED BY API / 🖥️ optional local | `engines/whisper` (opt) | API by default; local if GPU added |

### 7.1 Clone bootstrap script

Save as `scripts/clone-sources.sh`. Clones FORK/EMBED + REFERENCE repos into structured dirs (shallow to save space on the laptop). Stirling PDF runs via Docker so the clone is optional/reference.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Components that become part of OmniX
mkdir -p vendor
git clone --depth 1 https://github.com/OpenCut-app/OpenCut.git              vendor/opencut
git clone --depth 1 https://github.com/codedbytahir/motionforge.git         vendor/motionforge
git clone --depth 1 https://github.com/jeeliz/jeelizFaceFilter.git          vendor/jeeliz

# Optional local engines (private/free generation; GPU-recommended, slow on CPU).
# Same engines power the Cloud-GPU lane. Clone now; install/run only when you opt in.
mkdir -p engines
git clone --depth 1 https://github.com/comfyanonymous/ComfyUI.git           engines/comfyui
git clone --depth 1 https://github.com/invoke-ai/InvokeAI.git               engines/invokeai
git clone --depth 1 https://github.com/facefusion/facefusion.git            engines/facefusion
git clone --depth 1 https://github.com/wunjo-ce/wunjo.git                   engines/wunjo
git clone --depth 1 https://github.com/hacksider/Deep-Live-Cam.git          engines/deep-live-cam

# Reference-only (study UX, do not run as an engine)
mkdir -p reference
# GIMP is large; clone only if you want the source reference:
# git clone --depth 1 https://github.com/GNOME/gimp.git                     reference/gimp

# Stirling PDF: prefer Docker image; clone only for reference/customization:
# git clone --depth 1 https://github.com/Stirling-Tools/Stirling-PDF.git    reference/stirling-pdf

echo "Done. MediaPipe is consumed as the @mediapipe/tasks-vision npm package (no clone)."
echo "Whisper is consumed via the OpenAI API by default (engines/whisper optional, GPU-rec.)."
```

> Add `vendor/` and `reference/` to `.gitignore` (don't commit third-party trees into your repo; the script reproduces them). Pin specific tags/commits later for reproducibility (D-06).

### 7.2 License watch

- **GPL** components (ComfyUI, GIMP) are **reference only** and not linked into OmniX — keeps your codebase free of GPL obligations.
- **MIT / Apache-2.0** components (Stirling PDF, OpenCut, MotionForge, Jeeliz, MediaPipe) are safe to fork/embed.
- **FFmpeg** is called as an external binary (not statically linked) — the usual safe-usage pattern.
- Since OmniX is a personal, non-distributed tool, license risk is low regardless — but the above keeps the door open to open-sourcing it later.

---

## 8. Local Working Directory & Data Model

- **Working dir:** `~/OmniX/workspace/` with per-module subfolders (`pdf/`, `video/`, `image/`, `face/`) and an `exports/` folder.
- **Job DB:** `~/OmniX/omnix.db` (SQLite). Tables: `jobs`, `assets`, `api_calls` (provider, tokens/cost).
- **No cloud storage.** Files are uploaded to an API only transiently for a specific AI action, then the result is written back locally.
- **History/audit:** the `api_calls` table is your record of "what got sent where + what it cost" — satisfies the "record key decisions/actions" preference.

---

## 9. Build Roadmap

Phased so you always have something runnable, but **all four modules are in scope** (not an MVP cut).

| Phase | Deliverable | Why this order |
|---|---|---|
| **P0 — Foundation** | Next.js shell, module router, Tailwind, Zustand, SQLite job model, Docker Compose with Stirling PDF, `.env` plumbing, `clone-sources.sh` | Establishes the orchestration spine + the local/cloud boundary once |
| **P1 — PDF Manager** | Full Stirling PDF integration + Claude AI layer | Mostly local, no GPU/video complexity — proves the pattern end-to-end |
| **P2 — Image Editor** | Browser canvas editor + Nano Banana + gpt-image | Pure API integration; no local heavy processing |
| **P3 — Video Editor** | OpenCut fork embedded + FFmpeg jobs + Whisper captions + Higgsfield/fal.ai gen + MotionForge | Most complex; benefits from job model maturing in P1–P2 |
| **P3.5 — Cloud-GPU lane** | Provider router gains the rented-GPU last-resort (RunPod/fal.ai GPU running open models); "use unrestricted" toggle | Unlocks fewer-guardrail image/video + the future real-time swap path |
| **P4 — Face / AR** | Browser AR (Jeeliz/MediaPipe) first, then fal.ai photo/video swap, then Cloud-GPU swap | Browser AR is server-independent; swap layers on the P2/P3.5 work |
| **P5 — Polish** | Cost dashboard, "spend so far", history, unified export, provider-chain toggles, cost + consent guardrails | Cross-cutting UX over a working system |

---

## 10. Decision Log

| ID | Decision | Alternatives considered | Why |
|---|---|---|---|
| D-01 | Single-user, no auth | Multi-user/self-host | Confirmed personal tool; avoids enormous complexity |
| D-02 | **Local-first + cloud-assisted**, not "100% local" | Fully local (source doc) | CPU-only laptop can't run local SD/FaceFusion/Whisper |
| D-03 | Generative AI via **pay-per-use APIs** | Local models; monthly subscriptions | No GPU; user wants per-use credits, no subscriptions |
| D-04 | Image AI = **Nano Banana** primary, gpt-image fallback | Local ComfyUI/InvokeAI | No GPU; Nano Banana is cheap (~$0.039/img) & strong at edits |
| D-05 | Face swap via **fal.ai**; FaceFusion = reference only | Local FaceFusion; "FaceHugger" | GPU-bound locally; FaceHugger unverifiable; fal.ai is per-call |
| D-06 | Clone sources into `vendor/` + `reference/`, pin later | Submodules; npm only | Auditable + forkable per principle; shallow to save disk |
| D-07 | Show **cost estimate** before each AI action | Silent calls | Pay-per-use → must control spend |
| D-08 | ComfyUI/InvokeAI kept as **reference** for a future GPU path | Delete them | Cheap to keep the door open if you add a GPU box later |
| D-09 | Vercel deploy is **future**; design the local/cloud split now | Build for Vercel now | Avoids premature work; only Stirling+FFmpeg need relocation later |
| D-10 | Face-swap outputs support watermark/metadata; don't defeat filters | No safeguards | Deepfake-misuse risk mitigation |
| D-11 | OpenRouter = **text + some image** fallback only, not video/face/audio | OpenRouter as universal fallback | It doesn't serve video gen, face swap, or transcription |
| D-12 | **Provider Abstraction Layer** with per-function ordered fallback chains; **fal.ai** is the multi-model gateway for video/face/audio | Single provider per function | Resilience + "always have backups" requirement (Q1) |
| D-13 | **Cheapest model is the default**; escalate to pricier/GPU only on failure | Quality-first; fixed ceiling | User chose cheapest-defaults; pay-per-use discipline |
| D-14 | Add a **rented Cloud-GPU lane** (open-weight models) as the unrestricted last-resort | Consumer APIs only | User wants fewer guardrails; no local GPU; pay-per-hour fits no-subscription rule |
| D-15 | Managed-API guardrails **cannot** be removed app-side; only the open-model GPU lane is genuinely permissive | Pretend app can strip filters | Technical reality — filters run on provider servers |
| D-16 | Retain **consent reminder + watermark/C2PA option** for real-person face swap; no illegal-content support | No safeguards | Deepfake-misuse / legal boundary, independent of guardrails |
| D-17 | **Image module = both** manual browser-canvas editing **and** AI edits | AI-only; manual-only | User wants both options available (Q2) |
| D-18 | **Browser AR ships first**; real-time *swap* deferred to Cloud-GPU lane | Block on local realtime | No local GPU; browser AR covers instant need now (Q5) |
| D-19 | Reference repos promoted to **optional local-generation engines** (`engines/`) — three lanes: managed API, rented Cloud-GPU, local | Keep them reference-only | User wants local generation *and* API; same engines serve local + Cloud-GPU lanes (one integration, two deploys) |
| D-20 | Stack choices fixed: **bun**, **Konva** (canvas), **OpenCut classic** embedded as a route, **RunPod** Cloud-GPU, **cold-start per job** | pnpm; Fabric; iframe; Vast/fal-GPU; warm-start | User-confirmed (OQ-2b/3/4/6/7/8) |

---

## 11. Open Questions

**All resolved during brainstorming** (see Decision Log D-12, D-17–D-20):
- ~~OQ-1~~ → support both video providers behind the router (cheapest fal.ai default, Higgsfield fallback).
- ~~OQ-2~~ → both manual canvas editing **and** AI edits are in scope.
- ~~OQ-5~~ → browser AR ships first; real-time swap deferred to Cloud-GPU lane; photo + video swap via fal.ai.
- ~~OQ-2b~~ → **Konva** for manual image editing.
- ~~OQ-3~~ → **bun**.
- ~~OQ-4~~ → **embed OpenCut as a route** inside OmniX.
- ~~OQ-6~~ → **OpenCut classic** (stable).
- ~~OQ-7~~ → **RunPod** as the default Cloud-GPU provider.
- ~~OQ-8~~ → **cold-start per job** (cheapest; lane is last-resort).

No blocking open questions remain. Implementation-detail decisions are deferred to the plan/execution docs the planning skill will produce.

---

## 12. Out of Scope (this version)

- Multi-user, accounts, sharing, or hosting others' files.
- Local GPU inference (ComfyUI/FaceFusion/local Whisper) — revisit only if a GPU machine is added (D-08).
- Real-time GPU face swap (Deep-Live-Cam) unless OQ-5 says otherwise.
- Mobile app / native desktop packaging.
- Monetization, marketplace, or any commercial surface.

---

*Compiled from [omnix-sources.md](omnix-sources.md) + verified provider research (June 2026). Supersedes the source doc's "100% local" architecture per the CPU-only constraint.*
