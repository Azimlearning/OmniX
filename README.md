# OmniX

**OmniX** is a **local-first, single-user AI creative super-tool** — PDF management, video editing, image editing, and AI face features, all behind one Next.js app. Deterministic file work runs locally; generative AI runs through pay-per-use cloud APIs (with optional rented-GPU and fully-local lanes).

> [!NOTE]
> **This is a personal project for personal use.** OmniX is an integration layer — it stands on the shoulders of the open-source projects credited below. It forks/embeds some, runs others as services, and can optionally run several as local AI engines. See [Built On](#-built-on--forked--referenced-projects).

> One app. Four modules. Local-first.

| Module | Replaces | Engine(s) |
|---|---|---|
| 📄 **PDF Manager** | iLovePDF, Acrobat, Smallpdf | Stirling PDF (local) + Claude (AI) |
| 🎬 **Video Editor** | CapCut, Premiere, Clipchamp | OpenCut + FFmpeg (local) + Whisper/Higgsfield/fal.ai (cloud) |
| 🖼️ **Image Editor** | Photoshop, Canva, Firefly | Konva canvas (local) + Nano Banana/gpt-image (cloud) |
| 🙂 **Face / AI** | FaceApp, Reface, Parallel.Live | fal.ai swap (cloud) + MediaPipe/Jeeliz AR (browser) |

---

## 🧩 Built On — Forked & Referenced Projects

OmniX would not exist without these. Each is integrated in one of four ways:

- **🔧 Forked / Embedded** — code becomes part of OmniX.
- **🐳 Run as Service** — run as a container/binary, integrated via its API.
- **🖥️ Optional Local Engine** — installable open-weight AI engine you can run locally (GPU-recommended) for private, free, unrestricted generation. Off by default on CPU-only hardware.
- **📖 Reference** — studied for patterns/UX.

| Project | Stars | License | Role in OmniX | Mode |
|---|---|---|---|---|
| [Stirling-PDF](https://github.com/Stirling-Tools/Stirling-PDF) | ⭐76k | MIT | PDF engine (60+ tools, REST API) | 🐳 Run as Service |
| [OpenCut](https://github.com/OpenCut-app/OpenCut) | ⭐55.9k | MIT | Video timeline editor UI (`classic` branch) | 🔧 Forked / Embedded |
| [FFmpeg](https://github.com/FFmpeg/FFmpeg) | ⭐48k | LGPL/GPL | Video cut / encode / transcode | 🐳 Run as Service (binary) |
| [MotionForge](https://github.com/codedbytahir/motionforge) | — | MIT | Programmatic video generation | 🔧 Forked / Embedded |
| [JeelizFaceFilter](https://github.com/jeeliz/jeelizFaceFilter) | — | Apache-2.0 | Real-time browser AR face filters | 🔧 Forked / Embedded |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) | ⭐30k | Apache-2.0 | Face-landmark detection (browser/WASM) | 🔧 Embedded (npm) |
| [ComfyUI](https://github.com/comfyanonymous/ComfyUI) | ⭐73k | GPL | Local image gen/edit (Stable Diffusion / Flux) | 🖥️ Optional Local Engine |
| [InvokeAI](https://github.com/invoke-ai/InvokeAI) | ⭐24k | Apache-2.0 | Friendlier local image gen/edit UI | 🖥️ Optional Local Engine |
| [FaceFusion](https://github.com/facefusion/facefusion) | ⭐28.8k | see repo | Local face swap (photo + video) | 🖥️ Optional Local Engine |
| [Wunjo CE](https://github.com/wunjo-ce/wunjo) | ⭐1.2k | MIT | Local lip-sync / voice / extras | 🖥️ Optional Local Engine |
| [Deep-Live-Cam](https://github.com/hacksider/Deep-Live-Cam) | — | see repo | Local real-time face swap (future) | 🖥️ Optional Local Engine |
| [GIMP](https://github.com/GNOME/gimp) | — | GPL | Image-editor feature/UX reference | 📖 Reference |
| [OpenAI Whisper](https://github.com/openai/whisper) | ⭐80k | MIT | Transcription (API by default; local if GPU) | ☁️ API / 🖥️ optional |

Run [`scripts/clone-sources.sh`](scripts/clone-sources.sh) to fetch these into `vendor/`, `engines/`, and `reference/`. Those directories are git-ignored — the script reproduces them, so OmniX's own repo stays free of third-party trees (and of GPL obligations, since GPL projects are kept as separate engines/reference, never linked into the app).

### ☁️ Cloud AI providers (pay-per-use)

[Anthropic Claude](https://www.anthropic.com/api) · [OpenAI (gpt-image + Whisper)](https://platform.openai.com/docs/) · [Google Gemini 2.5 Flash Image — "Nano Banana"](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash-image) · [fal.ai](https://fal.ai) (face swap + image→video gateway) · [Higgsfield](https://higgsfield.ai) (video gen) · [OpenRouter](https://openrouter.ai) (text/image fallback) · [RunPod](https://runpod.io) (rented Cloud-GPU lane).

---

## ✨ Why OmniX

- 🗂️ **One app, four toolkits** — stop juggling a dozen web tools and subscriptions.
- 🔒 **Local-first & private** — your files live on your machine; cloud APIs are opt-in per action and clearly labelled 🟢 local vs ☁️ cloud.
- 💸 **No subscriptions** — pay-per-use API credits only; every AI action shows an estimated cost first, and spend is logged locally.
- 🔁 **Resilient by design** — a provider router gives every AI function an ordered fallback chain, so one provider being down/over-limit doesn't break a feature.
- 🧱 **Forkable & auditable** — every component is open source and pinned locally.

---

## 🏗️ Architecture (short)

```
Next.js app (shell · module router · job queue · PROVIDER ROUTER)
   ├── 🟢 Local:    Stirling PDF (Docker) · FFmpeg · SQLite · file store
   ├── ☁️ Managed:  Claude · Nano Banana · gpt-image · Whisper · fal.ai · Higgsfield
   ├── 🖥️ Browser:  MediaPipe · JeelizFaceFilter (WASM/WebGL AR)
   └── ⚡ Cloud-GPU: RunPod → ComfyUI/Flux · Wan · FaceFusion (unrestricted, pay-per-hour)
                    (same engines optionally run locally once a GPU exists)
```

Full detail: [`refdocs/OmniX-PRD.md`](refdocs/OmniX-PRD.md).

---

## 🚀 Getting Started

> The application is implemented. Remaining live-verification gates are paid-provider billing, a
> deployed RunPod endpoint, and Docker for three newer PDF checks; see
> [`refdocs/STATUS.md`](refdocs/STATUS.md) for the current checklist.

### Requirements
- [Node.js](https://nodejs.org/) + [bun](https://bun.sh)
- [Docker](https://www.docker.com/) (for Stirling PDF)
- [FFmpeg](https://ffmpeg.org/download.html) on your PATH
- API keys (pay-per-use): OpenAI, Anthropic, Google Gemini, fal.ai, Higgsfield, OpenRouter, RunPod — add to `.env.local`

### Setup (intended)
```bash
# 1. Clone external source projects (forks, engines, references)
bash scripts/clone-sources.sh

# 2. Install deps
bun install

# 3. Start local backend services
docker compose up -d        # Stirling PDF, etc.

# 4. Run the app
bun dev                     # http://localhost:3000
```

Open `/dashboard` to review the local job ledger, estimated spend, provider-chain configuration, and
download outputs recorded in the workspace. The dashboard never exposes API-key values and downloads
only files attached to a recorded OmniX job.

---

## 📁 Repo Layout

```
OmniX/
├── CLAUDE.md                  # AI operating brief (read first)
├── README.md
├── scripts/clone-sources.sh   # fetch forked/engine/reference repos
├── refdocs/
│   ├── OmniX-PRD.md           # source of truth (what & why)
│   ├── omnix-sources.md       # original research
│   ├── changelog/
│   │   ├── CHANGELOG.md        # mandatory session log
│   │   └── DECISIONS.md        # ADRs
│   ├── plans/                  # plan docs (planning skill)
│   └── execution/              # execution docs (planning skill)
├── vendor/        # 🔧 forked/embedded (git-ignored)
├── engines/       # 🖥️ optional local AI engines (git-ignored)
└── reference/     # 📖 study-only (git-ignored)
```

---

## ⚖️ Legal & Ethics

For **personal use**. Two boundaries OmniX keeps regardless of which generation lane is used:

- **Respect upstream licenses.** GPL components (ComfyUI, GIMP) are run as separate engines / kept as reference — never linked into OmniX's own source. MIT/Apache components are forked/embedded per their terms. Credit is given above and retained in each vendored repo.
- **Face swap is consent-gated.** Face-swapping real, identifiable people without consent can be illegal (impersonation, non-consensual imagery). OmniX keeps a consent reminder and an optional watermark/C2PA tag, and is **not** built to produce illegal content.

---

*Built on the open-source projects credited above. Compiled from [`refdocs/OmniX-PRD.md`](refdocs/OmniX-PRD.md) · 2026-06-19.*
